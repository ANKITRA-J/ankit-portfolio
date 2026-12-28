import {
  createSessionToken,
  isAuthenticated,
  json,
  makeSessionCookie,
  SESSION_TTL_SEC,
  verifyPassword,
  type PagesContext,
} from './_shared';

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  const configured = Boolean(env.ADMIN_PASSWORD);
  const dbBound = Boolean(env.DB);
  const authenticated = configured ? await isAuthenticated(request, env) : false;
  return json({ configured, authenticated, dbBound });
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env.ADMIN_PASSWORD) {
    return json(
      { error: 'ADMIN_PASSWORD secret is not configured in Cloudflare Pages.' },
      { status: 503 }
    );
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    return json({ error: 'Password is required' }, { status: 400 });
  }

  const valid = await verifyPassword(password, env.ADMIN_PASSWORD);
  if (!valid) {
    await new Promise((r) => setTimeout(r, 350));
    return json({ error: 'Invalid password' }, { status: 401 });
  }

  const token = await createSessionToken(env.ADMIN_PASSWORD);
  return json(
    { authenticated: true, dbBound: Boolean(env.DB) },
    {
      headers: {
        'Set-Cookie': makeSessionCookie(request, token, SESSION_TTL_SEC),
      },
    }
  );
}

export async function onRequestDelete({ request }: PagesContext): Promise<Response> {
  return json(
    { authenticated: false },
    {
      headers: {
        'Set-Cookie': makeSessionCookie(request, '', 0),
      },
    }
  );
}
