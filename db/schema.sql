-- ankit-portfolio — Neon Postgres schema (via Vercel Marketplace)
-- Compatible with PostgreSQL 15+ / Neon Serverless Postgres (`@neondatabase/serverless`).
-- Safe to re-run (idempotent DDL: IF NOT EXISTS / CREATE OR REPLACE).
-- Note: Do NOT use deprecated `@vercel/postgres` — use Neon via `vercel integration add neon`.

-- Reusable updated_at trigger helper
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Project cartridges (mirrors src/content.config.ts)
CREATE TABLE IF NOT EXISTS projects (
  id                text PRIMARY KEY,
  sort_order        integer NOT NULL DEFAULT 50,
  slot              text NOT NULL,
  title             text NOT NULL,
  short_title       text NOT NULL,
  codename          text NOT NULL,
  area              text NOT NULL CHECK (area IN ('FPGA', 'CPU', 'GPU', 'AI', 'SYS')),
  type              text NOT NULL CHECK (type IN ('wasm', 'video', 'web', 'info')),
  demo_id           text CHECK (
                      demo_id IS NULL OR demo_id IN (
                        'pyrocore', 'shrikefly', 'quantum-shrike', 'shrikenigma',
                        'shrike-scope', 'shrike-print', 'dancing-crab', 'stack16', 'freedoom'
                      )
                    ),
  media_url         text,
  poster_url        text,
  media_caption     text,
  media_is_video    boolean NOT NULL DEFAULT false,
  one_line_result   text NOT NULL,
  tags              text[] NOT NULL DEFAULT '{}',
  shell_color       text NOT NULL DEFAULT '#4f6b5c',
  label_accent      text NOT NULL DEFAULT '#f6f4ef',
  label_ink         text NOT NULL DEFAULT '#1f1e1c',
  art_variant       text NOT NULL DEFAULT 'scope' CHECK (
                      art_variant IN (
                        'neurons', 'quantum', 'fireworks', 'rotors',
                        'scope', 'bridge', 'crab', 'blocks', 'doom'
                      )
                    ),
  repo_url          text,
  live_url          text,
  updated_at_label  text NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  problem           text NOT NULL DEFAULT '',
  role              text NOT NULL DEFAULT '',
  design            text NOT NULL DEFAULT '',
  results           jsonb NOT NULL DEFAULT '[]'::jsonb, -- [{ "label": "...", "value": "..." }]
  would_change      text NOT NULL DEFAULT '',
  body_md           text NOT NULL DEFAULT '',
  hidden            boolean NOT NULL DEFAULT false,
  featured_chip     text CHECK (featured_chip IS NULL OR featured_chip IN ('AI', 'FPGA', 'GPU', 'CPU')),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_sort_order ON projects (sort_order ASC, id ASC);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 2. Hero callouts (mirrors SiliconHero.astro tabs + editable experience & summary)
CREATE TABLE IF NOT EXISTS hero_callouts (
  id             text PRIMARY KEY,
  tab_id         text NOT NULL CHECK (tab_id IN ('FPGA', 'CPU', 'GPU', 'SW')),
  short_label    text NOT NULL,
  sub_label      text NOT NULL,
  heading_label  text NOT NULL,
  kind           text NOT NULL CHECK (kind IN ('MEASURED', 'STUDY / FOCUS')),
  summary        text NOT NULL,
  experience     text NOT NULL DEFAULT '',
  side           text NOT NULL CHECK (side IN ('left', 'right')),
  slot_index     integer NOT NULL DEFAULT 0,
  trace_idx      integer NOT NULL DEFAULT 0,
  accent         text NOT NULL DEFAULT '#38e58d',
  target_ref     text NOT NULL DEFAULT '#projects',
  sort_order     integer NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hero_callouts_tab_order
  ON hero_callouts (tab_id ASC, sort_order ASC, id ASC);

DROP TRIGGER IF EXISTS trg_hero_callouts_updated_at ON hero_callouts;
CREATE TRIGGER trg_hero_callouts_updated_at
  BEFORE UPDATE ON hero_callouts
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 3. Competitions (Kaggle & Hackathons, mirrors src/data/site.ts CompetitionEntry)
CREATE TABLE IF NOT EXISTS competitions (
  id              text PRIMARY KEY,
  kind            text NOT NULL CHECK (kind IN ('kaggle', 'hackathon')),
  title           text NOT NULL,
  event           text NOT NULL,
  event_date      text NOT NULL,
  status          text NOT NULL,
  summary         text NOT NULL,
  url             text,
  is_placeholder  boolean NOT NULL DEFAULT false,
  sort_order      integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_competitions_kind_order
  ON competitions (kind ASC, sort_order ASC, id ASC);

DROP TRIGGER IF EXISTS trg_competitions_updated_at ON competitions;
CREATE TRIGGER trg_competitions_updated_at
  BEFORE UPDATE ON competitions
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 4. Writing entries (Medium / blog links + research papers / tech reports)
CREATE TABLE IF NOT EXISTS writing_entries (
  id                  text PRIMARY KEY,
  entry_type          text NOT NULL CHECK (entry_type IN ('medium', 'paper')),
  title               text NOT NULL,
  url                 text NOT NULL,
  published_date      text NOT NULL,
  venue_or_read_time  text NOT NULL DEFAULT '',
  source              text NOT NULL DEFAULT 'manual' CHECK (source IN ('medium-rss', 'repo-draft', 'manual')),
  summary             text NOT NULL,
  metrics             text[] NOT NULL DEFAULT '{}',
  tags                text[] NOT NULL DEFAULT '{}',
  sort_order          integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_writing_entries_type_date
  ON writing_entries (entry_type ASC, sort_order ASC, published_date DESC);

DROP TRIGGER IF EXISTS trg_writing_entries_updated_at ON writing_entries;
CREATE TRIGGER trg_writing_entries_updated_at
  BEFORE UPDATE ON writing_entries
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 5. Site settings (key-value JSONB for heroStatement, aboutParagraphs, nowBuilding, links, etc.)
CREATE TABLE IF NOT EXISTS site_settings (
  key          text PRIMARY KEY,
  value        jsonb NOT NULL,
  description  text NOT NULL DEFAULT '',
  updated_at   timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Optional example seed (uncomment and customize with your own verified data):
-- INSERT INTO site_settings (key, value, description)
-- VALUES
--   ('hero_statement', '"Hardware-software systems built on tight silicon budgets."'::jsonb, 'Primary hero subtitle'),
--   ('contact_links', '{"github":"https://github.com/ANKITRA-J","kaggle":"https://www.kaggle.com/AnkitRaj4004"}'::jsonb, 'Public profile URLs')
-- ON CONFLICT (key) DO NOTHING;
