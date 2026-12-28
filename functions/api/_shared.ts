export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB?: D1Database;
  ADMIN_PASSWORD?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export const SESSION_COOKIE = 'ankit_admin_session';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();

export function json(
  data: unknown,
  init: { status?: number; cacheControl?: string; headers?: Record<string, string> } = {}
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': init.cacheControl ?? 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(init.headers ?? {}),
  };
  return new Response(JSON.stringify(data), {
    status: init.status ?? 200,
    headers,
  });
}

async function sha256Bytes(input: string): Promise<Uint8Array<ArrayBuffer>> {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return new Uint8Array(buf);
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

function fromHex(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function sessionKey(secret: string): Promise<CryptoKey> {
  const raw = await sha256Bytes(`ankit-portfolio-session-v1:${secret}`);
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function signPayload(payload: string, secret: string): Promise<string> {
  const key = await sessionKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return toHex(new Uint8Array(sig));
}

export async function verifyPassword(presented: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256Bytes(presented), sha256Bytes(expected)]);
  return timingSafeEqualBytes(a, b);
}

export async function createSessionToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const payload = `${exp}.${toHex(nonceBytes)}`;
  const sig = await signPayload(payload, secret);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sigHex] = parts;
  if (!/^\d+$/.test(expStr) || !/^[0-9a-f]{24}$/i.test(nonce)) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const sigBytes = fromHex(sigHex);
  if (!sigBytes) return false;
  const expectedHex = await signPayload(`${expStr}.${nonce}`, secret);
  const expectedBytes = fromHex(expectedHex);
  if (!expectedBytes) return false;
  return timingSafeEqualBytes(sigBytes, expectedBytes);
}

export function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

export function makeSessionCookie(request: Request, value: string, maxAge: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isHttps ? '; Secure' : ''}`;
}

export async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  const secret = env.ADMIN_PASSWORD;
  if (!secret) return false;

  const authHeader = request.headers.get('authorization') ?? '';
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (bearerMatch) {
    return verifyPassword(bearerMatch[1].trim(), secret);
  }

  const cookie = getCookie(request, SESSION_COOKIE);
  if (!cookie) return false;
  return verifySessionToken(cookie, secret);
}

export async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_PASSWORD) {
    return json(
      { error: 'ADMIN_PASSWORD secret is not configured in Cloudflare Pages.' },
      { status: 503 }
    );
  }
  const ok = await isAuthenticated(request, env);
  if (!ok) {
    return json({ error: 'Authentication required' }, { status: 401 });
  }
  return null;
}
