# Deploying `ankit-portfolio` to Vercel + Neon Postgres

This guide upgrades the portfolio from static-only `localStorage` preview drafts to a Vercel-hosted static site backed by **Neon Postgres** via the **Vercel Marketplace** — without slowing down or breaking the static Astro build.

> **Important:** `@vercel/postgres` and `@vercel/kv` are **sunset**. Always use **Neon Postgres** (`@neondatabase/serverless` + `DATABASE_URL`) provisioned through the Vercel Marketplace.

---

## 1. Keep the Static Build Clean

As committed right now, `astro.config.mjs` uses `output: 'static'` and `package.json` has **no** database dependency so `npm run build` works offline with zero env vars.

Vercel serves static files from `dist/` on the CDN **and** automatically compiles standalone files inside `api/` at the project root as Vercel Functions — so you do **not** need to switch Astro to SSR just to expose `/api/content`.

---

## 2. Link the Project & Provision Neon Postgres

Install the Vercel CLI if needed (`npm i -g vercel@latest`), then link the repository and add Neon from the Vercel Marketplace:

```bash
cd ankit-portfolio
vercel link

# Provision Neon Postgres via Vercel Marketplace (alias: `vercel install neon`)
# Automatically creates the DB, connects it to your project, and injects DATABASE_URL.
vercel integration add neon

# Pull provisioned env vars into .env.local (never commit .env.local)
vercel env pull .env.local --yes
```

> Prefer a browser? Open **Vercel Dashboard → Storage / Integrations → Marketplace → Neon Postgres**, connect it to this project across Production/Preview/Development, then run `vercel env pull .env.local --yes`.
>
> Note: Do **not** use `vercel storage create` for Postgres — that command is only for first-party Blob and Global Config stores.

---

## 3. Apply `db/schema.sql`

The schema creates five tables with `updated_at` triggers and strict check constraints:

- `projects` — cartridges matching `src/content.config.ts`
- `hero_callouts` — `SiliconHero.astro` callouts with editable **`summary`** and **`experience`** fields
- `competitions` — Kaggle & hackathon entries
- `writing_entries` — Medium / blog links and research papers / technical reports
- `site_settings` — JSONB key-value settings (hero statement, bio, links, etc.)

Apply it via `psql`:

```bash
source <(grep -v '^#' .env.local | sed 's/^/export /')
psql "$DATABASE_URL" -f db/schema.sql
```

Alternatively, paste the contents of `db/schema.sql` into the **Neon Console → SQL Editor** and run it once (the DDL is idempotent and safe to re-run).

---

## 4. Set `ADMIN_TOKEN` (and Optional Sync Vars)

Generate a cryptographically random bearer token and store it in Vercel env vars:

```bash
openssl rand -hex 32
```

Add the value to Vercel (Production, and optionally Preview / Development):

```bash
vercel env add ADMIN_TOKEN production
# Optional RSS / GitHub sync vars (used by build scripts, not exposed to browsers):
vercel env add MEDIUM_USERNAME production
vercel env add GITHUB_TOKEN production
```

For local testing, fill in `.env.local` using `.env.example` as a template. Never commit `.env.local` or hardcode `ADMIN_TOKEN` in client code.

---

## 5. Wire `vercel-api/content.ts` → `api/content.ts`

Install `@neondatabase/serverless` (requires Node.js 19+; Vercel's default Node.js 26/24/22 LTS runtimes on Fluid Compute support it natively — avoid deprecated Node 20):

```bash
npm install @neondatabase/serverless
mkdir -p api
cp vercel-api/content.ts api/content.ts
```

Key design choices in `api/content.ts`:

- **Default Node.js runtime on Fluid Compute** (omits `runtime = 'edge'`).
- **Lazy client initialization (`getSql()`)** so importing the file never throws when `DATABASE_URL` is absent.
- **Public `GET /api/content`** (or `?collection=projects|hero_callouts|competitions|writing_entries|site_settings`) with short CDN caching (`s-maxage=60, stale-while-revalidate=300`).
- **Protected `POST` / `DELETE`** checking `Authorization: Bearer $ADMIN_TOKEN` via SHA-256 + `crypto.timingSafeEqual` (returns `503` if `ADMIN_TOKEN` is unset, `401` on mismatch).
- **Parameterized tagged-template SQL queries** with allow-listed enums and URL validation.

If you plan to run `vercel dev` locally, also add `@types/node` as a devDependency if your TypeScript setup requests Node built-in types for `node:crypto` and `Buffer`.

### Smoke Test After Deploying (`vercel --prod`)

```bash
# Public read (all collections)
curl -sS https://your-project.vercel.app/api/content | jq 'keys'

# Protected upsert (example: site_settings)
curl -sS -X POST "https://your-project.vercel.app/api/content?collection=site_settings" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"key":"hero_statement","value":"Hardware-software systems built on tight silicon budgets.","description":"Hero subtitle"}'

# Protected delete
curl -sS -X DELETE "https://your-project.vercel.app/api/content?collection=site_settings&key=hero_statement" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 6. Switch `/admin` to API Mode

Today `src/pages/admin.astro` saves drafts into `localStorage` (`ar09-custom-projects`, `portfolio-custom-competitions`, `portfolio-custom-writing`). To switch it to live Neon-backed persistence:

1. Add an Admin Token input to `/admin` that saves the token in `sessionStorage` only (cleared when the tab closes — never embed it in HTML or JS bundles).
2. Replace `write(key, arr)` calls with `fetch('/api/content?collection=...', ...)`:

```ts
const token = sessionStorage.getItem('admin_token') || '';

async function upsertItem(collection: string, item: Record<string, unknown>) {
  const res = await fetch(`/api/content?collection=${encodeURIComponent(collection)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ item }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function deleteItem(collection: string, id: string) {
  const res = await fetch(
    `/api/content?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
```

3. On `/` (`index.astro` / client script), optionally fetch `/api/content` to hydrate edits from `hero_callouts`, `projects`, `competitions`, `writing_entries`, and `site_settings` over the static fallback content. Keep static files as the instant first paint so the site stays fast and resilient even if the API is unreachable.
4. Keep `Export Backup JSON` / `Download .md` in `/admin` so Git remains your canonical source-of-truth archive.

---

## 7. Point `ankitraj.is-a.dev` to Vercel

1. In **Vercel Dashboard → Project → Settings → Domains**, add `ankitraj.is-a.dev` (disable the `www` redirect).
2. Copy the **exact DNS record** Vercel displays for your project (`A` record IP or `CNAME`) and any `TXT` verification record (`_vercel.ankitraj.is-a.dev`) if Vercel asks for one.
3. Fork/update [`is-a-dev/register`](https://github.com/is-a-dev/register) and add `domains/ankitraj.json`:

```json
{
  "owner": {
    "username": "ANKITRA-J"
  },
  "records": {
    "A": ["<exact-ip-shown-in-vercel-dashboard>"]
  }
}
```

   (If Vercel requests ownership verification, also add `domains/_vercel.ankitraj.json` with the exact `TXT` value shown in Vercel.)
4. Open a PR in `is-a-dev/register`. Once merged and DNS propagates, Vercel automatically provisions and renews TLS for `https://ankitraj.is-a.dev`.

---

## 8. Quick Security Checklist

- [ ] `.env.local` is gitignored and never committed.
- [ ] `DATABASE_URL` and `ADMIN_TOKEN` exist only in Vercel environment variables / local `.env.local`.
- [ ] Rotate `ADMIN_TOKEN` immediately if leaked in screenshots, logs, or chat.
- [ ] Keep `vercel-api/content.ts` (or `api/content.ts`) fail-closed when `ADMIN_TOKEN` is missing.
- [ ] Run `npm run build` locally without `DATABASE_URL` to confirm static builds stay green.
