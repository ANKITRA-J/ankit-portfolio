-- ankit-portfolio — Cloudflare D1 (SQLite) schema
-- Mirrors db/schema.sql for Cloudflare Pages Functions + D1 binding `DB`.
-- Safe to re-run (idempotent DDL: IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS projects (
  id                TEXT PRIMARY KEY,
  sort_order        INTEGER NOT NULL DEFAULT 50,
  slot              TEXT NOT NULL,
  title             TEXT NOT NULL,
  short_title       TEXT NOT NULL,
  codename          TEXT NOT NULL,
  area              TEXT NOT NULL CHECK (area IN ('FPGA', 'CPU', 'GPU', 'AI', 'SYS')),
  type              TEXT NOT NULL CHECK (type IN ('sim', 'wasm', 'video', 'web', 'info')),
  demo_id           TEXT,
  media_url         TEXT,
  poster_url        TEXT,
  media_caption     TEXT,
  media_is_video    INTEGER NOT NULL DEFAULT 0,
  one_line_result   TEXT NOT NULL,
  tags_json         TEXT NOT NULL DEFAULT '[]',
  shell_color       TEXT NOT NULL DEFAULT '#4f6b5c',
  label_accent      TEXT NOT NULL DEFAULT '#f6f4ef',
  label_ink         TEXT NOT NULL DEFAULT '#1f1e1c',
  art_variant       TEXT NOT NULL DEFAULT 'scope',
  repo_url          TEXT,
  live_url          TEXT,
  updated_at_label  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now')),
  problem           TEXT NOT NULL DEFAULT '',
  role              TEXT NOT NULL DEFAULT '',
  design            TEXT NOT NULL DEFAULT '',
  results_json      TEXT NOT NULL DEFAULT '[]',
  would_change      TEXT NOT NULL DEFAULT '',
  body_md           TEXT NOT NULL DEFAULT '',
  hidden            INTEGER NOT NULL DEFAULT 0,
  featured_chip     TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_projects_sort_order ON projects (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS hero_callouts (
  id             TEXT PRIMARY KEY,
  tab_id         TEXT NOT NULL CHECK (tab_id IN ('FPGA', 'CPU', 'GPU', 'SW')),
  short_label    TEXT NOT NULL,
  sub_label      TEXT NOT NULL,
  heading_label  TEXT NOT NULL,
  summary        TEXT NOT NULL,
  experience     TEXT NOT NULL DEFAULT '',
  side           TEXT NOT NULL CHECK (side IN ('left', 'right')),
  slot_index     INTEGER NOT NULL DEFAULT 0,
  trace_idx      INTEGER NOT NULL DEFAULT 0,
  accent         TEXT NOT NULL DEFAULT '#38e58d',
  target_ref     TEXT NOT NULL DEFAULT '#projects',
  sort_order     INTEGER NOT NULL DEFAULT 0,
  is_active      INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_hero_callouts_tab_order ON hero_callouts (tab_id ASC, sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS competitions (
  id              TEXT PRIMARY KEY,
  kind            TEXT NOT NULL CHECK (kind IN ('kaggle', 'hackathon')),
  title           TEXT NOT NULL,
  event           TEXT NOT NULL,
  event_date      TEXT NOT NULL,
  status          TEXT NOT NULL,
  summary         TEXT NOT NULL,
  url             TEXT,
  is_placeholder  INTEGER NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_competitions_kind_order ON competitions (kind ASC, sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS writing_entries (
  id                  TEXT PRIMARY KEY,
  entry_type          TEXT NOT NULL CHECK (entry_type IN ('medium', 'paper')),
  title               TEXT NOT NULL,
  url                 TEXT NOT NULL,
  published_date      TEXT NOT NULL,
  venue_or_read_time  TEXT NOT NULL DEFAULT '',
  source              TEXT NOT NULL DEFAULT 'manual',
  summary             TEXT NOT NULL,
  metrics_json        TEXT NOT NULL DEFAULT '[]',
  tags_json           TEXT NOT NULL DEFAULT '[]',
  sort_order          INTEGER NOT NULL DEFAULT 0,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_writing_entries_type_date ON writing_entries (entry_type ASC, sort_order ASC, published_date DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  key          TEXT PRIMARY KEY,
  value_json   TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
