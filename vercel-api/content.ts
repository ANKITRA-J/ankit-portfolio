/**
 * Reference Vercel Function for Neon Postgres (via Vercel Marketplace).
 *
 * Usage:
 *   1. Install `@neondatabase/serverless` when enabling dynamic API mode on Vercel.
 *      (Do NOT use deprecated `@vercel/postgres`.)
 *   2. Copy this file to `api/content.ts` at the project root so Vercel exposes `/api/content`.
 *   3. Set `DATABASE_URL` (auto-provisioned via `vercel integration add neon`) and `ADMIN_TOKEN`.
 *
 * Runtime:
 *   Uses the default Node.js runtime on Fluid Compute (no `runtime = 'edge'`).
 *   Reads/writes via standard Web API `Request` / `Response` named exports.
 *
 * Security:
 *   - `GET` is public read-only (cached briefly at the CDN edge).
 *   - `POST` and `DELETE` require `Authorization: Bearer <ADMIN_TOKEN>` checked via
 *     SHA-256 + `crypto.timingSafeEqual` (fail-closed with 503 if `ADMIN_TOKEN` is unset).
 *   - All SQL queries are parameterized tagged templates; no dynamic SQL interpolation.
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

const COLLECTIONS = [
  'projects',
  'hero_callouts',
  'competitions',
  'writing_entries',
  'site_settings',
] as const;

type CollectionName = (typeof COLLECTIONS)[number];

const AREAS = new Set(['FPGA', 'CPU', 'GPU', 'AI', 'SYS']);
const PROJECT_TYPES = new Set(['wasm', 'video', 'web', 'info']);
const DEMO_IDS = new Set([
  'pyrocore',
  'shrikefly',
  'quantum-shrike',
  'shrikenigma',
  'shrike-scope',
  'shrike-print',
  'dancing-crab',
  'stack16',
  'freedoom',
]);
const ART_VARIANTS = new Set([
  'neurons',
  'quantum',
  'fireworks',
  'rotors',
  'scope',
  'bridge',
  'crab',
  'blocks',
  'doom',
]);
const FEATURED_CHIPS = new Set(['AI', 'FPGA', 'GPU', 'CPU']);
const HERO_TABS = new Set(['FPGA', 'CPU', 'GPU', 'SW']);
const CALLOUT_KINDS = new Set(['MEASURED', 'STUDY / FOCUS']);
const CALLOUT_SIDES = new Set(['left', 'right']);
const COMP_KINDS = new Set(['kaggle', 'hackathon']);
const WRITING_TYPES = new Set(['medium', 'paper']);
const WRITING_SOURCES = new Set(['medium-rss', 'repo-draft', 'manual']);

const MAX_BODY_BYTES = 128 * 1024;

// Lazy client initialization so importing this module never throws when DATABASE_URL is unset.
let _sql: NeonQueryFunction<false, false> | null = null;

function getSql(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new ConfigError('DATABASE_URL is not configured');
    }
    _sql = neon(url);
  }
  return _sql;
}

class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function corsHeaders(request: Request): Record<string, string> {
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const reqOrigin = request.headers.get('origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  if (allowedOrigin && reqOrigin === allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return headers;
}

function jsonResponse(
  data: unknown,
  init: { status?: number; cacheControl?: string; request: Request }
): Response {
  return new Response(JSON.stringify(data), {
    status: init.status ?? 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': init.cacheControl ?? 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(init.request),
    },
  });
}

function isCollectionName(value: string | null): value is CollectionName {
  return value !== null && (COLLECTIONS as readonly string[]).includes(value);
}

function verifyAdminToken(request: Request): Response | null {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    return jsonResponse(
      { error: 'Server ADMIN_TOKEN is not configured' },
      { status: 503, request }
    );
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return jsonResponse({ error: 'Unauthorized' }, { status: 401, request });
  }

  const presentedDigest = createHash('sha256').update(match[1], 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest();
  if (!timingSafeEqual(presentedDigest, expectedDigest)) {
    return jsonResponse({ error: 'Unauthorized' }, { status: 401, request });
  }
  return null;
}

function reqStr(obj: Record<string, unknown>, field: string, maxLen = 4000): string {
  const v = obj[field];
  if (typeof v !== 'string' || !v.trim()) {
    throw new ValidationError(`Field "${field}" must be a non-empty string`);
  }
  const trimmed = v.trim();
  if (trimmed.length > maxLen) {
    throw new ValidationError(`Field "${field}" exceeds maximum length (${maxLen})`);
  }
  return trimmed;
}

function optStr(obj: Record<string, unknown>, field: string, fallback = '', maxLen = 8000): string {
  const v = obj[field];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== 'string') {
    throw new ValidationError(`Field "${field}" must be a string`);
  }
  const trimmed = v.trim();
  if (trimmed.length > maxLen) {
    throw new ValidationError(`Field "${field}" exceeds maximum length (${maxLen})`);
  }
  return trimmed;
}

function optNullableUrl(obj: Record<string, unknown>, field: string): string | null {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') {
    throw new ValidationError(`Field "${field}" must be a URL string or null`);
  }
  const trimmed = v.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new ValidationError(`Field "${field}" must use http(s) or a relative path`);
    }
    return trimmed;
  } catch {
    throw new ValidationError(`Field "${field}" is not a valid URL`);
  }
}

function optEnum<T extends string>(
  obj: Record<string, unknown>,
  field: string,
  allowed: Set<string>,
  fallback: T
): T {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v !== 'string' || !allowed.has(v)) {
    throw new ValidationError(`Field "${field}" must be one of: ${Array.from(allowed).join(', ')}`);
  }
  return v as T;
}

function optNullableEnum(
  obj: Record<string, unknown>,
  field: string,
  allowed: Set<string>
): string | null {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string' || !allowed.has(v)) {
    throw new ValidationError(`Field "${field}" must be null or one of: ${Array.from(allowed).join(', ')}`);
  }
  return v;
}

function optInt(obj: Record<string, unknown>, field: string, fallback = 0): number {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v !== 'number' || !Number.isInteger(v)) {
    throw new ValidationError(`Field "${field}" must be an integer`);
  }
  return v;
}

function optBool(obj: Record<string, unknown>, field: string, fallback = false): boolean {
  const v = obj[field];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== 'boolean') {
    throw new ValidationError(`Field "${field}" must be a boolean`);
  }
  return v;
}

function optStringArray(obj: Record<string, unknown>, field: string): string[] {
  const v = obj[field];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || !v.every((item) => typeof item === 'string')) {
    throw new ValidationError(`Field "${field}" must be an array of strings`);
  }
  return v.map((s) => s.trim()).filter(Boolean).slice(0, 32);
}

function optResultsArray(obj: Record<string, unknown>, field: string): { label: string; value: string }[] {
  const v = obj[field];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    throw new ValidationError(`Field "${field}" must be an array of { label, value } objects`);
  }
  return v.slice(0, 32).map((item) => {
    if (!item || typeof item !== 'object') {
      throw new ValidationError(`Each item in "${field}" must be an object`);
    }
    const rec = item as Record<string, unknown>;
    return {
      label: reqStr(rec, 'label', 160),
      value: reqStr(rec, 'value', 240),
    };
  });
}

function validateId(raw: string): string {
  const id = raw.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/.test(id)) {
    throw new ValidationError('Invalid identifier format (use alphanumeric, ., _, or -; max 96 chars)');
  }
  return id;
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    throw new ValidationError(`Request body exceeds ${MAX_BODY_BYTES} bytes`);
  }
  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
    throw new ValidationError(`Request body exceeds ${MAX_BODY_BYTES} bytes`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ValidationError('Invalid JSON payload');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ValidationError('JSON body must be an object');
  }
  return parsed as Record<string, unknown>;
}

function handleError(err: unknown, request: Request): Response {
  if (err instanceof ValidationError) {
    return jsonResponse({ error: err.message }, { status: 400, request });
  }
  if (err instanceof ConfigError) {
    console.error('[api/content] config error:', err.message);
    return jsonResponse({ error: 'Database is not configured' }, { status: 503, request });
  }
  console.error('[api/content] unexpected error:', err);
  return jsonResponse({ error: 'Internal server error' }, { status: 500, request });
}

export async function OPTIONS(request: Request): Promise<Response> {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: Request): Promise<Response> {
  try {
    const sql = getSql();
    const collection = new URL(request.url).searchParams.get('collection');
    const cacheControl = 'public, s-maxage=60, stale-while-revalidate=300';

    if (collection === null) {
      const [projects, hero_callouts, competitions, writing_entries, site_settings] =
        await Promise.all([
          sql`SELECT * FROM projects ORDER BY sort_order ASC, id ASC`,
          sql`SELECT * FROM hero_callouts WHERE is_active = true ORDER BY tab_id ASC, sort_order ASC, id ASC`,
          sql`SELECT * FROM competitions ORDER BY kind ASC, sort_order ASC, id ASC`,
          sql`SELECT * FROM writing_entries ORDER BY entry_type ASC, sort_order ASC, published_date DESC`,
          sql`SELECT key, value, description, updated_at FROM site_settings ORDER BY key ASC`,
        ]);
      return jsonResponse(
        { projects, hero_callouts, competitions, writing_entries, site_settings },
        { cacheControl, request }
      );
    }

    if (!isCollectionName(collection)) {
      throw new ValidationError(`Unknown collection. Expected one of: ${COLLECTIONS.join(', ')}`);
    }

    let rows: Record<string, unknown>[];
    switch (collection) {
      case 'projects':
        rows = await sql`SELECT * FROM projects ORDER BY sort_order ASC, id ASC`;
        break;
      case 'hero_callouts':
        rows = await sql`SELECT * FROM hero_callouts ORDER BY tab_id ASC, sort_order ASC, id ASC`;
        break;
      case 'competitions':
        rows = await sql`SELECT * FROM competitions ORDER BY kind ASC, sort_order ASC, id ASC`;
        break;
      case 'writing_entries':
        rows = await sql`SELECT * FROM writing_entries ORDER BY entry_type ASC, sort_order ASC, published_date DESC`;
        break;
      case 'site_settings':
        rows = await sql`SELECT key, value, description, updated_at FROM site_settings ORDER BY key ASC`;
        break;
    }

    return jsonResponse({ collection, items: rows }, { cacheControl, request });
  } catch (err) {
    return handleError(err, request);
  }
}

export async function POST(request: Request): Promise<Response> {
  const authError = verifyAdminToken(request);
  if (authError) return authError;

  try {
    const sql = getSql();
    const urlCollection = new URL(request.url).searchParams.get('collection');
    const body = await readJsonBody(request);
    const collectionRaw = urlCollection ?? (typeof body.collection === 'string' ? body.collection : null);

    if (!isCollectionName(collectionRaw)) {
      throw new ValidationError(`Unknown collection. Expected one of: ${COLLECTIONS.join(', ')}`);
    }

    const item =
      body.item && typeof body.item === 'object' && !Array.isArray(body.item)
        ? (body.item as Record<string, unknown>)
        : body;

    let saved: Record<string, unknown>;

    switch (collectionRaw) {
      case 'projects': {
        const id = validateId(reqStr(item, 'id', 96));
        const sortOrder = optInt(item, 'sort_order', 50);
        const slot = reqStr(item, 'slot', 32);
        const title = reqStr(item, 'title', 200);
        const shortTitle = reqStr(item, 'short_title', 80);
        const codename = reqStr(item, 'codename', 40);
        const area = optEnum(item, 'area', AREAS, 'SYS');
        const type = optEnum(item, 'type', PROJECT_TYPES, 'info');
        const demoId = optNullableEnum(item, 'demo_id', DEMO_IDS);
        const mediaUrl = optNullableUrl(item, 'media_url');
        const posterUrl = optNullableUrl(item, 'poster_url');
        const mediaCaption = optStr(item, 'media_caption', '', 400) || null;
        const mediaIsVideo = optBool(item, 'media_is_video', false);
        const oneLineResult = reqStr(item, 'one_line_result', 280);
        const tags = optStringArray(item, 'tags');
        const shellColor = optStr(item, 'shell_color', '#4f6b5c', 32);
        const labelAccent = optStr(item, 'label_accent', '#f6f4ef', 32);
        const labelInk = optStr(item, 'label_ink', '#1f1e1c', 32);
        const artVariant = optEnum(item, 'art_variant', ART_VARIANTS, 'scope');
        const repoUrl = optNullableUrl(item, 'repo_url');
        const liveUrl = optNullableUrl(item, 'live_url');
        const updatedAtLabel = optStr(
          item,
          'updated_at_label',
          new Date().toISOString().slice(0, 10),
          32
        );
        const problem = optStr(item, 'problem', '', 4000);
        const role = optStr(item, 'role', '', 4000);
        const design = optStr(item, 'design', '', 6000);
        const resultsJson = JSON.stringify(optResultsArray(item, 'results'));
        const wouldChange = optStr(item, 'would_change', '', 4000);
        const bodyMd = optStr(item, 'body_md', '', 16000);
        const hidden = optBool(item, 'hidden', false);
        const featuredChip = optNullableEnum(item, 'featured_chip', FEATURED_CHIPS);

        const [row] = await sql`
          INSERT INTO projects (
            id, sort_order, slot, title, short_title, codename, area, type, demo_id,
            media_url, poster_url, media_caption, media_is_video, one_line_result, tags,
            shell_color, label_accent, label_ink, art_variant, repo_url, live_url,
            updated_at_label, problem, role, design, results, would_change, body_md,
            hidden, featured_chip
          ) VALUES (
            ${id}, ${sortOrder}, ${slot}, ${title}, ${shortTitle}, ${codename}, ${area}, ${type}, ${demoId},
            ${mediaUrl}, ${posterUrl}, ${mediaCaption}, ${mediaIsVideo}, ${oneLineResult}, ${tags},
            ${shellColor}, ${labelAccent}, ${labelInk}, ${artVariant}, ${repoUrl}, ${liveUrl},
            ${updatedAtLabel}, ${problem}, ${role}, ${design}, ${resultsJson}::jsonb, ${wouldChange}, ${bodyMd},
            ${hidden}, ${featuredChip}
          )
          ON CONFLICT (id) DO UPDATE SET
            sort_order = EXCLUDED.sort_order,
            slot = EXCLUDED.slot,
            title = EXCLUDED.title,
            short_title = EXCLUDED.short_title,
            codename = EXCLUDED.codename,
            area = EXCLUDED.area,
            type = EXCLUDED.type,
            demo_id = EXCLUDED.demo_id,
            media_url = EXCLUDED.media_url,
            poster_url = EXCLUDED.poster_url,
            media_caption = EXCLUDED.media_caption,
            media_is_video = EXCLUDED.media_is_video,
            one_line_result = EXCLUDED.one_line_result,
            tags = EXCLUDED.tags,
            shell_color = EXCLUDED.shell_color,
            label_accent = EXCLUDED.label_accent,
            label_ink = EXCLUDED.label_ink,
            art_variant = EXCLUDED.art_variant,
            repo_url = EXCLUDED.repo_url,
            live_url = EXCLUDED.live_url,
            updated_at_label = EXCLUDED.updated_at_label,
            problem = EXCLUDED.problem,
            role = EXCLUDED.role,
            design = EXCLUDED.design,
            results = EXCLUDED.results,
            would_change = EXCLUDED.would_change,
            body_md = EXCLUDED.body_md,
            hidden = EXCLUDED.hidden,
            featured_chip = EXCLUDED.featured_chip
          RETURNING *
        `;
        saved = row;
        break;
      }

      case 'hero_callouts': {
        const id = validateId(reqStr(item, 'id', 96));
        const tabId = optEnum(item, 'tab_id', HERO_TABS, 'FPGA');
        const shortLabel = reqStr(item, 'short_label', 60);
        const subLabel = reqStr(item, 'sub_label', 80);
        const headingLabel = reqStr(item, 'heading_label', 120);
        const kind = optEnum(item, 'kind', CALLOUT_KINDS, 'STUDY / FOCUS');
        const summary = reqStr(item, 'summary', 1000);
        const experience = optStr(item, 'experience', '', 2000);
        const side = optEnum(item, 'side', CALLOUT_SIDES, 'left');
        const slotIndex = optInt(item, 'slot_index', 0);
        const traceIdx = optInt(item, 'trace_idx', 0);
        const accent = optStr(item, 'accent', '#38e58d', 32);
        const targetRef = optStr(item, 'target_ref', '#projects', 200);
        const sortOrder = optInt(item, 'sort_order', 0);
        const isActive = optBool(item, 'is_active', true);

        const [row] = await sql`
          INSERT INTO hero_callouts (
            id, tab_id, short_label, sub_label, heading_label, kind,
            summary, experience, side, slot_index, trace_idx, accent,
            target_ref, sort_order, is_active
          ) VALUES (
            ${id}, ${tabId}, ${shortLabel}, ${subLabel}, ${headingLabel}, ${kind},
            ${summary}, ${experience}, ${side}, ${slotIndex}, ${traceIdx}, ${accent},
            ${targetRef}, ${sortOrder}, ${isActive}
          )
          ON CONFLICT (id) DO UPDATE SET
            tab_id = EXCLUDED.tab_id,
            short_label = EXCLUDED.short_label,
            sub_label = EXCLUDED.sub_label,
            heading_label = EXCLUDED.heading_label,
            kind = EXCLUDED.kind,
            summary = EXCLUDED.summary,
            experience = EXCLUDED.experience,
            side = EXCLUDED.side,
            slot_index = EXCLUDED.slot_index,
            trace_idx = EXCLUDED.trace_idx,
            accent = EXCLUDED.accent,
            target_ref = EXCLUDED.target_ref,
            sort_order = EXCLUDED.sort_order,
            is_active = EXCLUDED.is_active
          RETURNING *
        `;
        saved = row;
        break;
      }

      case 'competitions': {
        const id = validateId(reqStr(item, 'id', 96));
        const kind = optEnum(item, 'kind', COMP_KINDS, 'hackathon');
        const title = reqStr(item, 'title', 200);
        const event = reqStr(item, 'event', 200);
        const eventDate = optStr(item, 'event_date', new Date().toISOString().slice(0, 10), 60);
        const status = reqStr(item, 'status', 80);
        const summary = reqStr(item, 'summary', 2000);
        const url = optNullableUrl(item, 'url');
        const isPlaceholder = optBool(item, 'is_placeholder', false);
        const sortOrder = optInt(item, 'sort_order', 0);

        const [row] = await sql`
          INSERT INTO competitions (
            id, kind, title, event, event_date, status, summary, url, is_placeholder, sort_order
          ) VALUES (
            ${id}, ${kind}, ${title}, ${event}, ${eventDate}, ${status}, ${summary}, ${url}, ${isPlaceholder}, ${sortOrder}
          )
          ON CONFLICT (id) DO UPDATE SET
            kind = EXCLUDED.kind,
            title = EXCLUDED.title,
            event = EXCLUDED.event,
            event_date = EXCLUDED.event_date,
            status = EXCLUDED.status,
            summary = EXCLUDED.summary,
            url = EXCLUDED.url,
            is_placeholder = EXCLUDED.is_placeholder,
            sort_order = EXCLUDED.sort_order
          RETURNING *
        `;
        saved = row;
        break;
      }

      case 'writing_entries': {
        const id = validateId(reqStr(item, 'id', 96));
        const entryType = optEnum(item, 'entry_type', WRITING_TYPES, 'medium');
        const title = reqStr(item, 'title', 240);
        const entryUrl = optNullableUrl(item, 'url');
        if (!entryUrl) {
          throw new ValidationError('Field "url" is required for writing_entries');
        }
        const publishedDate = optStr(
          item,
          'published_date',
          new Date().toISOString().slice(0, 10),
          40
        );
        const venueOrReadTime = optStr(item, 'venue_or_read_time', '', 160);
        const source = optEnum(item, 'source', WRITING_SOURCES, 'manual');
        const summary = reqStr(item, 'summary', 3000);
        const metrics = optStringArray(item, 'metrics');
        const tags = optStringArray(item, 'tags');
        const sortOrder = optInt(item, 'sort_order', 0);

        const [row] = await sql`
          INSERT INTO writing_entries (
            id, entry_type, title, url, published_date, venue_or_read_time,
            source, summary, metrics, tags, sort_order
          ) VALUES (
            ${id}, ${entryType}, ${title}, ${entryUrl}, ${publishedDate}, ${venueOrReadTime},
            ${source}, ${summary}, ${metrics}, ${tags}, ${sortOrder}
          )
          ON CONFLICT (id) DO UPDATE SET
            entry_type = EXCLUDED.entry_type,
            title = EXCLUDED.title,
            url = EXCLUDED.url,
            published_date = EXCLUDED.published_date,
            venue_or_read_time = EXCLUDED.venue_or_read_time,
            source = EXCLUDED.source,
            summary = EXCLUDED.summary,
            metrics = EXCLUDED.metrics,
            tags = EXCLUDED.tags,
            sort_order = EXCLUDED.sort_order
          RETURNING *
        `;
        saved = row;
        break;
      }

      case 'site_settings': {
        const key = validateId(reqStr(item, 'key', 96));
        if (item.value === undefined) {
          throw new ValidationError('Field "value" is required for site_settings');
        }
        const valueJson = JSON.stringify(item.value);
        const description = optStr(item, 'description', '', 400);

        const [row] = await sql`
          INSERT INTO site_settings (key, value, description)
          VALUES (${key}, ${valueJson}::jsonb, ${description})
          ON CONFLICT (key) DO UPDATE SET
            value = EXCLUDED.value,
            description = EXCLUDED.description
          RETURNING key, value, description, updated_at
        `;
        saved = row;
        break;
      }
    }

    return jsonResponse({ collection: collectionRaw, item: saved }, { status: 200, request });
  } catch (err) {
    return handleError(err, request);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const authError = verifyAdminToken(request);
  if (authError) return authError;

  try {
    const sql = getSql();
    const url = new URL(request.url);
    let collectionRaw = url.searchParams.get('collection');
    let targetId = url.searchParams.get('id') ?? url.searchParams.get('key');

    if (!collectionRaw || !targetId) {
      const body = await readJsonBody(request);
      collectionRaw = collectionRaw ?? (typeof body.collection === 'string' ? body.collection : null);
      targetId =
        targetId ??
        (typeof body.id === 'string'
          ? body.id
          : typeof body.key === 'string'
            ? body.key
            : null);
    }

    if (!isCollectionName(collectionRaw)) {
      throw new ValidationError(`Unknown collection. Expected one of: ${COLLECTIONS.join(', ')}`);
    }
    if (!targetId) {
      throw new ValidationError('Query param or body field "id" (or "key" for site_settings) is required');
    }

    const id = validateId(targetId);
    let deleted: Record<string, unknown>[];

    switch (collectionRaw) {
      case 'projects':
        deleted = await sql`DELETE FROM projects WHERE id = ${id} RETURNING id`;
        break;
      case 'hero_callouts':
        deleted = await sql`DELETE FROM hero_callouts WHERE id = ${id} RETURNING id`;
        break;
      case 'competitions':
        deleted = await sql`DELETE FROM competitions WHERE id = ${id} RETURNING id`;
        break;
      case 'writing_entries':
        deleted = await sql`DELETE FROM writing_entries WHERE id = ${id} RETURNING id`;
        break;
      case 'site_settings':
        deleted = await sql`DELETE FROM site_settings WHERE key = ${id} RETURNING key`;
        break;
    }

    if (deleted.length === 0) {
      return jsonResponse({ error: 'Not found' }, { status: 404, request });
    }
    return jsonResponse({ collection: collectionRaw, deleted: id }, { status: 200, request });
  } catch (err) {
    return handleError(err, request);
  }
}
