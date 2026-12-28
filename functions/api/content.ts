import {
  isAuthenticated,
  json,
  requireAdmin,
  type D1Database,
  type PagesContext,
} from './_shared';

const COLLECTIONS = [
  'projects',
  'hero_callouts',
  'competitions',
  'writing_entries',
  'site_settings',
] as const;

type CollectionName = (typeof COLLECTIONS)[number];

const AREAS = new Set(['FPGA', 'CPU', 'GPU', 'AI', 'SYS']);
const PROJECT_TYPES = new Set(['sim', 'wasm', 'video', 'web', 'info']);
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
const HERO_TABS = new Set(['FPGA', 'CPU', 'GPU', 'SW']);
const CALLOUT_SIDES = new Set(['left', 'right']);
const COMP_KINDS = new Set(['kaggle', 'hackathon']);
const WRITING_TYPES = new Set(['medium', 'paper']);
const MAX_BODY_BYTES = 256 * 1024;

class ValidationError extends Error {}

function isCollectionName(v: string | null): v is CollectionName {
  return v !== null && (COLLECTIONS as readonly string[]).includes(v);
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function reqStr(obj: Record<string, unknown>, field: string, maxLen = 4000): string {
  const v = obj[field];
  if (typeof v !== 'string' || !v.trim()) throw new ValidationError(`"${field}" is required`);
  const s = v.trim();
  if (s.length > maxLen) throw new ValidationError(`"${field}" exceeds ${maxLen} characters`);
  return s;
}

function optStr(obj: Record<string, unknown>, field: string, fallback = '', maxLen = 8000): string {
  const v = obj[field];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== 'string') throw new ValidationError(`"${field}" must be a string`);
  const s = v.trim();
  if (s.length > maxLen) throw new ValidationError(`"${field}" exceeds ${maxLen} characters`);
  return s;
}

function optNullableUrl(obj: Record<string, unknown>, field: string): string | null {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') throw new ValidationError(`"${field}" must be a string`);
  const s = v.trim();
  if (!s) return null;
  if (s.startsWith('/') || s.startsWith('#')) return s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      throw new ValidationError(`"${field}" must use http(s) or relative path`);
    }
    return s;
  } catch {
    throw new ValidationError(`"${field}" is not a valid URL`);
  }
}

function optEnum<T extends string>(obj: Record<string, unknown>, field: string, allowed: Set<string>, fallback: T): T {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v !== 'string' || !allowed.has(v)) {
    throw new ValidationError(`"${field}" must be one of: ${Array.from(allowed).join(', ')}`);
  }
  return v as T;
}

function optNullableEnum(obj: Record<string, unknown>, field: string, allowed: Set<string>): string | null {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string' || !allowed.has(v)) {
    throw new ValidationError(`"${field}" must be null or one of: ${Array.from(allowed).join(', ')}`);
  }
  return v;
}

function optInt(obj: Record<string, unknown>, field: string, fallback = 0): number {
  const v = obj[field];
  if (v === undefined || v === null || v === '') return fallback;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isInteger(n)) throw new ValidationError(`"${field}" must be an integer`);
  return n;
}

function optBool(obj: Record<string, unknown>, field: string, fallback = false): boolean {
  const v = obj[field];
  if (v === undefined || v === null) return fallback;
  if (typeof v === 'boolean') return v;
  if (v === 1 || v === 'true') return true;
  if (v === 0 || v === 'false') return false;
  throw new ValidationError(`"${field}" must be a boolean`);
}

function optStrArray(obj: Record<string, unknown>, field: string): string[] {
  const v = obj[field];
  if (v === undefined || v === null) return [];
  if (typeof v === 'string') {
    return v.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 32);
  }
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) {
    throw new ValidationError(`"${field}" must be an array of strings`);
  }
  return v.map((s) => s.trim()).filter(Boolean).slice(0, 32);
}

function optResults(obj: Record<string, unknown>, field: string): { label: string; value: string }[] {
  const v = obj[field];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new ValidationError(`"${field}" must be an array`);
  return v.slice(0, 32).map((row) => {
    if (!row || typeof row !== 'object') throw new ValidationError(`Invalid "${field}" entry`);
    const r = row as Record<string, unknown>;
    return { label: reqStr(r, 'label', 160), value: reqStr(r, 'value', 240) };
  });
}

function validateId(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96);
  if (!s) throw new ValidationError('Invalid identifier');
  return s;
}

function mapProject(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    sortOrder: Number(r.sort_order ?? 50),
    slot: String(r.slot ?? 'CART'),
    title: String(r.title ?? ''),
    shortTitle: String(r.short_title ?? r.title ?? ''),
    codename: String(r.codename ?? 'CUSTOM'),
    area: String(r.area ?? 'SYS'),
    type: String(r.type ?? 'info'),
    demoId: r.demo_id ? String(r.demo_id) : null,
    mediaUrl: r.media_url ? String(r.media_url) : null,
    posterUrl: r.poster_url ? String(r.poster_url) : null,
    mediaCaption: r.media_caption ? String(r.media_caption) : null,
    mediaIsVideo: Boolean(r.media_is_video),
    oneLineResult: String(r.one_line_result ?? ''),
    tags: safeParseJson<string[]>(r.tags_json, []),
    shellColor: String(r.shell_color ?? '#4f6b5c'),
    labelAccent: String(r.label_accent ?? '#f6f4ef'),
    labelInk: String(r.label_ink ?? '#1f1e1c'),
    artVariant: String(r.art_variant ?? 'scope'),
    repoUrl: r.repo_url ? String(r.repo_url) : null,
    liveUrl: r.live_url ? String(r.live_url) : null,
    updatedAt: String(r.updated_at_label ?? ''),
    problem: String(r.problem ?? ''),
    role: String(r.role ?? ''),
    design: String(r.design ?? ''),
    results: safeParseJson<{ label: string; value: string }[]>(r.results_json, []),
    wouldChange: String(r.would_change ?? ''),
    hidden: Boolean(r.hidden),
  };
}

function mapCallout(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    tabId: String(r.tab_id ?? 'GPU'),
    title: String(r.heading_label ?? ''),
    tag: String(r.short_label ?? ''),
    linkLabel: String(r.sub_label ?? ''),
    note: String(r.summary ?? ''),
    exp: String(r.experience ?? ''),
    side: String(r.side ?? 'left'),
    slot: Number(r.slot_index ?? 0),
    traceIdx: Number(r.trace_idx ?? 0),
    accent: String(r.accent ?? '#38e58d'),
    linkHref: String(r.target_ref ?? '#projects'),
    isActive: Boolean(r.is_active),
  };
}

function mapCompetition(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    kind: String(r.kind ?? 'hackathon'),
    title: String(r.title ?? ''),
    event: String(r.event ?? ''),
    date: String(r.event_date ?? ''),
    status: String(r.status ?? ''),
    summary: String(r.summary ?? ''),
    url: r.url ? String(r.url) : '',
    hidden: Boolean(r.is_placeholder),
  };
}

function mapWriting(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    entryType: String(r.entry_type ?? 'medium'),
    title: String(r.title ?? ''),
    url: String(r.url ?? ''),
    date: String(r.published_date ?? ''),
    meta: String(r.venue_or_read_time ?? ''),
    source: String(r.source ?? 'manual'),
    summary: String(r.summary ?? ''),
    metrics: safeParseJson<string[]>(r.metrics_json, []),
    tags: safeParseJson<string[]>(r.tags_json, []),
  };
}

function mapSetting(r: Record<string, unknown>) {
  return {
    key: String(r.key),
    value: safeParseJson<unknown>(r.value_json, null),
    description: String(r.description ?? ''),
    updatedAt: String(r.updated_at ?? ''),
  };
}

async function readCollection(db: D1Database, name: CollectionName) {
  switch (name) {
    case 'projects': {
      const { results = [] } = await db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC').all();
      return results.map(mapProject);
    }
    case 'hero_callouts': {
      const { results = [] } = await db.prepare('SELECT * FROM hero_callouts ORDER BY tab_id ASC, sort_order ASC, id ASC').all();
      return results.map(mapCallout);
    }
    case 'competitions': {
      const { results = [] } = await db.prepare('SELECT * FROM competitions ORDER BY kind ASC, sort_order ASC, id ASC').all();
      return results.map(mapCompetition);
    }
    case 'writing_entries': {
      const { results = [] } = await db.prepare('SELECT * FROM writing_entries ORDER BY entry_type ASC, sort_order ASC, published_date DESC').all();
      return results.map(mapWriting);
    }
    case 'site_settings': {
      const { results = [] } = await db.prepare('SELECT key, value_json, description, updated_at FROM site_settings ORDER BY key ASC').all();
      return results.map(mapSetting);
    }
  }
}

async function upsertItem(db: D1Database, collection: CollectionName, item: Record<string, unknown>) {
  const nowIso = new Date().toISOString().slice(0, 10);
  switch (collection) {
    case 'projects': {
      const shortTitle = optStr(item, 'shortTitle', optStr(item, 'short_title', ''), 80);
      const title = reqStr(item, 'title', 200);
      const id = validateId(optStr(item, 'id', shortTitle || title, 96));
      const sortOrder = optInt(item, 'sortOrder', optInt(item, 'sort_order', 50));
      const slot = optStr(item, 'slot', 'CART', 32) || 'CART';
      const codename = optStr(item, 'codename', 'CUSTOM', 40) || 'CUSTOM';
      const area = optEnum(item, 'area', AREAS, 'SYS');
      const type = optEnum(item, 'type', PROJECT_TYPES, 'info');
      const demoId = optNullableEnum(item, 'demoId', DEMO_IDS) ?? optNullableEnum(item, 'demo_id', DEMO_IDS);
      const mediaUrl = optNullableUrl(item, 'mediaUrl') ?? optNullableUrl(item, 'media_url');
      const posterUrl = optNullableUrl(item, 'posterUrl') ?? optNullableUrl(item, 'poster_url');
      const mediaCaption = optStr(item, 'mediaCaption', optStr(item, 'media_caption', '', 400), 400) || null;
      const mediaIsVideo = optBool(item, 'mediaIsVideo', optBool(item, 'media_is_video', mediaUrl ? /\.(mp4|webm|mov)(\?|$)/i.test(mediaUrl) : false)) ? 1 : 0;
      const oneLineResult = reqStr(item, 'oneLineResult' in item ? 'oneLineResult' : 'one_line_result', 280);
      const tagsJson = JSON.stringify(optStrArray(item, 'tags'));
      const shellColor = optStr(item, 'shellColor', optStr(item, 'shell_color', '#4f6b5c', 32), 32);
      const labelAccent = optStr(item, 'labelAccent', optStr(item, 'label_accent', '#f6f4ef', 32), 32);
      const labelInk = optStr(item, 'labelInk', optStr(item, 'label_ink', '#1f1e1c', 32), 32);
      const artVariant = optEnum(item, 'artVariant' in item ? 'artVariant' : 'art_variant', ART_VARIANTS, 'scope');
      const repoUrl = optNullableUrl(item, 'repoUrl') ?? optNullableUrl(item, 'repo_url');
      const liveUrl = optNullableUrl(item, 'liveUrl') ?? optNullableUrl(item, 'live_url');
      const updatedAtLabel = optStr(item, 'updatedAt', optStr(item, 'updated_at_label', nowIso, 32), 32);
      const problem = optStr(item, 'problem', '', 4000);
      const role = optStr(item, 'role', '', 4000);
      const design = optStr(item, 'design', '', 6000);
      const resultsJson = JSON.stringify(optResults(item, 'results'));
      const wouldChange = optStr(item, 'wouldChange', optStr(item, 'would_change', '', 4000), 4000);
      const hidden = optBool(item, 'hidden', false) ? 1 : 0;

      await db
        .prepare(
          `INSERT INTO projects (
            id, sort_order, slot, title, short_title, codename, area, type, demo_id,
            media_url, poster_url, media_caption, media_is_video, one_line_result, tags_json,
            shell_color, label_accent, label_ink, art_variant, repo_url, live_url,
            updated_at_label, problem, role, design, results_json, would_change, hidden, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            sort_order = excluded.sort_order,
            slot = excluded.slot,
            title = excluded.title,
            short_title = excluded.short_title,
            codename = excluded.codename,
            area = excluded.area,
            type = excluded.type,
            demo_id = excluded.demo_id,
            media_url = excluded.media_url,
            poster_url = excluded.poster_url,
            media_caption = excluded.media_caption,
            media_is_video = excluded.media_is_video,
            one_line_result = excluded.one_line_result,
            tags_json = excluded.tags_json,
            shell_color = excluded.shell_color,
            label_accent = excluded.label_accent,
            label_ink = excluded.label_ink,
            art_variant = excluded.art_variant,
            repo_url = excluded.repo_url,
            live_url = excluded.live_url,
            updated_at_label = excluded.updated_at_label,
            problem = excluded.problem,
            role = excluded.role,
            design = excluded.design,
            results_json = excluded.results_json,
            would_change = excluded.would_change,
            hidden = excluded.hidden,
            updated_at = datetime('now')`
        )
        .bind(
          id, sortOrder, slot, title, shortTitle || title.slice(0, 20), codename, area, type, demoId,
          mediaUrl, posterUrl, mediaCaption, mediaIsVideo, oneLineResult, tagsJson,
          shellColor, labelAccent, labelInk, artVariant, repoUrl, liveUrl,
          updatedAtLabel, problem, role, design, resultsJson, wouldChange, hidden
        )
        .run();
      return { id };
    }

    case 'hero_callouts': {
      const id = validateId(reqStr(item, 'id', 96));
      const inferTab = id.startsWith('cpu-') ? 'CPU' : id.startsWith('fpga-') ? 'FPGA' : id.startsWith('sw-') ? 'SW' : 'GPU';
      const tabId = optEnum(item, 'tabId' in item ? 'tabId' : 'tab_id', HERO_TABS, inferTab);
      const headingLabel = optStr(item, 'title', optStr(item, 'heading_label', '', 120), 120);
      const shortLabel = optStr(item, 'tag', optStr(item, 'short_label', '', 60), 60);
      const subLabel = optStr(item, 'linkLabel', optStr(item, 'sub_label', '', 80), 80);
      const summary = optStr(item, 'note', optStr(item, 'summary', '', 1000), 1000);
      const experience = optStr(item, 'exp', optStr(item, 'experience', '', 2000), 2000);
      const side = optEnum(item, 'side', CALLOUT_SIDES, 'left');
      const slotIndex = optInt(item, 'slot', optInt(item, 'slot_index', 0));
      const traceIdx = optInt(item, 'traceIdx', optInt(item, 'trace_idx', 0));
      const accent = optStr(item, 'accent', '#38e58d', 32);
      const targetRef = optStr(item, 'linkHref', optStr(item, 'target_ref', '', 200), 200);
      const isActive = optBool(item, 'isActive', optBool(item, 'is_active', true)) ? 1 : 0;

      await db
        .prepare(
          `INSERT INTO hero_callouts (
            id, tab_id, short_label, sub_label, heading_label, summary, experience,
            side, slot_index, trace_idx, accent, target_ref, sort_order, is_active, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            tab_id = excluded.tab_id,
            short_label = excluded.short_label,
            sub_label = excluded.sub_label,
            heading_label = excluded.heading_label,
            summary = excluded.summary,
            experience = excluded.experience,
            side = excluded.side,
            slot_index = excluded.slot_index,
            trace_idx = excluded.trace_idx,
            accent = excluded.accent,
            target_ref = excluded.target_ref,
            is_active = excluded.is_active,
            updated_at = datetime('now')`
        )
        .bind(id, tabId, shortLabel, subLabel, headingLabel, summary, experience, side, slotIndex, traceIdx, accent, targetRef, slotIndex, isActive)
        .run();
      return { id };
    }

    case 'competitions': {
      const title = reqStr(item, 'title', 200);
      const id = validateId(optStr(item, 'id', title, 96));
      const kind = optEnum(item, 'kind', COMP_KINDS, 'hackathon');
      const event = reqStr(item, 'event', 200);
      const eventDate = optStr(item, 'date', optStr(item, 'event_date', nowIso, 60), 60);
      const status = optStr(item, 'status', 'ENTRY', 80) || 'ENTRY';
      const summary = reqStr(item, 'summary', 2000);
      const url = optNullableUrl(item, 'url');
      const hidden = optBool(item, 'hidden', optBool(item, 'is_placeholder', false)) ? 1 : 0;
      const sortOrder = optInt(item, 'sortOrder', optInt(item, 'sort_order', 0));

      await db
        .prepare(
          `INSERT INTO competitions (
            id, kind, title, event, event_date, status, summary, url, is_placeholder, sort_order, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            kind = excluded.kind,
            title = excluded.title,
            event = excluded.event,
            event_date = excluded.event_date,
            status = excluded.status,
            summary = excluded.summary,
            url = excluded.url,
            is_placeholder = excluded.is_placeholder,
            sort_order = excluded.sort_order,
            updated_at = datetime('now')`
        )
        .bind(id, kind, title, event, eventDate, status, summary, url, hidden, sortOrder)
        .run();
      return { id };
    }

    case 'writing_entries': {
      const title = reqStr(item, 'title', 240);
      const id = validateId(optStr(item, 'id', title, 96));
      const entryType = optEnum(item, 'entryType' in item ? 'entryType' : 'entry_type', WRITING_TYPES, 'medium');
      const url = optNullableUrl(item, 'url');
      if (!url) throw new ValidationError('"url" is required');
      const publishedDate = optStr(item, 'date', optStr(item, 'published_date', nowIso, 40), 40);
      const meta = optStr(item, 'meta', optStr(item, 'venue_or_read_time', '', 160), 160);
      const source = optStr(item, 'source', 'manual', 40);
      const summary = reqStr(item, 'summary', 3000);
      const metricsJson = JSON.stringify(optStrArray(item, 'metrics'));
      const tagsJson = JSON.stringify(optStrArray(item, 'tags'));
      const sortOrder = optInt(item, 'sortOrder', optInt(item, 'sort_order', 0));

      await db
        .prepare(
          `INSERT INTO writing_entries (
            id, entry_type, title, url, published_date, venue_or_read_time,
            source, summary, metrics_json, tags_json, sort_order, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            entry_type = excluded.entry_type,
            title = excluded.title,
            url = excluded.url,
            published_date = excluded.published_date,
            venue_or_read_time = excluded.venue_or_read_time,
            source = excluded.source,
            summary = excluded.summary,
            metrics_json = excluded.metrics_json,
            tags_json = excluded.tags_json,
            sort_order = excluded.sort_order,
            updated_at = datetime('now')`
        )
        .bind(id, entryType, title, url, publishedDate, meta, source, summary, metricsJson, tagsJson, sortOrder)
        .run();
      return { id };
    }

    case 'site_settings': {
      const key = validateId(reqStr(item, 'key', 96));
      if (item.value === undefined) throw new ValidationError('"value" is required');
      const valueJson = JSON.stringify(item.value);
      const description = optStr(item, 'description', '', 400);

      await db
        .prepare(
          `INSERT INTO site_settings (key, value_json, description, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(key) DO UPDATE SET
            value_json = excluded.value_json,
            description = excluded.description,
            updated_at = datetime('now')`
        )
        .bind(key, valueJson, description)
        .run();
      return { key };
    }
  }
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return json({ error: 'D1 database binding "DB" is not configured' }, { status: 503 });
  }
  try {
    const url = new URL(request.url);
    const collection = url.searchParams.get('collection');
    const admin = await isAuthenticated(request, env);
    const cacheControl = admin || url.searchParams.has('fresh')
      ? 'no-store'
      : 'public, max-age=0, s-maxage=30, stale-while-revalidate=60';

    if (!collection) {
      const [projects, hero_callouts, competitions, writing_entries, site_settings] = await Promise.all(
        COLLECTIONS.map((c) => readCollection(env.DB!, c))
      );
      return json({ projects, hero_callouts, competitions, writing_entries, site_settings }, { cacheControl });
    }

    if (!isCollectionName(collection)) {
      return json({ error: `Unknown collection: ${collection}` }, { status: 400 });
    }

    const items = await readCollection(env.DB, collection);
    return json({ collection, items }, { cacheControl });
  } catch (err) {
    console.error('[api/content GET]', err);
    return json({ error: 'Failed to read database' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) {
    return json({ error: 'D1 database binding "DB" is not configured' }, { status: 503 });
  }

  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return json({ error: 'Request payload too large' }, { status: 413 });
    }
    const body = JSON.parse(text) as Record<string, unknown>;

    if (body.action === 'import_bulk') {
      const counts: Record<string, number> = { projects: 0, hero_callouts: 0, competitions: 0, writing_entries: 0, site_settings: 0 };
      const carts = Array.isArray(body.cartridges) ? body.cartridges : Array.isArray(body.projects) ? body.projects : [];
      for (const p of carts) {
        if (p && typeof p === 'object') { await upsertItem(env.DB, 'projects', p as Record<string, unknown>); counts.projects++; }
      }
      if (body.callouts && typeof body.callouts === 'object' && !Array.isArray(body.callouts)) {
        for (const [id, v] of Object.entries(body.callouts as Record<string, unknown>)) {
          if (v && typeof v === 'object') { await upsertItem(env.DB, 'hero_callouts', { ...(v as Record<string, unknown>), id }); counts.hero_callouts++; }
        }
      } else if (Array.isArray(body.hero_callouts)) {
        for (const c of body.hero_callouts) {
          if (c && typeof c === 'object') { await upsertItem(env.DB, 'hero_callouts', c as Record<string, unknown>); counts.hero_callouts++; }
        }
      }
      const comps = Array.isArray(body.competitions) ? body.competitions : [];
      for (const c of comps) {
        if (c && typeof c === 'object') { await upsertItem(env.DB, 'competitions', c as Record<string, unknown>); counts.competitions++; }
      }
      const writing = Array.isArray(body.writing) ? body.writing : Array.isArray(body.writing_entries) ? body.writing_entries : [];
      for (const w of writing) {
        if (w && typeof w === 'object') { await upsertItem(env.DB, 'writing_entries', w as Record<string, unknown>); counts.writing_entries++; }
      }
      const settings = Array.isArray(body.site_settings) ? body.site_settings : [];
      for (const s of settings) {
        if (s && typeof s === 'object') { await upsertItem(env.DB, 'site_settings', s as Record<string, unknown>); counts.site_settings++; }
      }
      return json({ ok: true, imported: counts });
    }

    const colRaw = typeof body.collection === 'string' ? body.collection : new URL(request.url).searchParams.get('collection');
    if (!isCollectionName(colRaw)) {
      return json({ error: `Unknown collection. Expected one of: ${COLLECTIONS.join(', ')}` }, { status: 400 });
    }
    const item = body.item && typeof body.item === 'object' && !Array.isArray(body.item)
      ? (body.item as Record<string, unknown>)
      : body;

    const saved = await upsertItem(env.DB, colRaw, item);
    return json({ ok: true, collection: colRaw, saved });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof SyntaxError) {
      return json({ error: err.message }, { status: 400 });
    }
    console.error('[api/content POST]', err);
    return json({ error: 'Database write failed' }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }: PagesContext): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) {
    return json({ error: 'D1 database binding "DB" is not configured' }, { status: 503 });
  }

  try {
    const url = new URL(request.url);
    let colRaw = url.searchParams.get('collection');
    let targetId = url.searchParams.get('id') ?? url.searchParams.get('key');

    if (!colRaw || !targetId) {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        colRaw = colRaw ?? (typeof body.collection === 'string' ? body.collection : null);
        targetId = targetId ?? (typeof body.id === 'string' ? body.id : typeof body.key === 'string' ? body.key : null);
      } catch {}
    }

    if (!isCollectionName(colRaw)) {
      return json({ error: 'Unknown collection' }, { status: 400 });
    }
    if (!targetId) {
      return json({ error: 'Missing id or key' }, { status: 400 });
    }
    const id = validateId(targetId);

    const tableSql: Record<CollectionName, string> = {
      projects: 'DELETE FROM projects WHERE id = ?',
      hero_callouts: 'DELETE FROM hero_callouts WHERE id = ?',
      competitions: 'DELETE FROM competitions WHERE id = ?',
      writing_entries: 'DELETE FROM writing_entries WHERE id = ?',
      site_settings: 'DELETE FROM site_settings WHERE key = ?',
    };
    const res = await env.DB.prepare(tableSql[colRaw]).bind(id).run();
    if (!res.meta?.changes) {
      return json({ error: 'Not found' }, { status: 404 });
    }
    return json({ ok: true, collection: colRaw, deleted: id });
  } catch (err) {
    console.error('[api/content DELETE]', err);
    return json({ error: 'Database delete failed' }, { status: 500 });
  }
}
