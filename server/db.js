import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(path.join(dataDir, 'capmaster.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS plays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  f1 TEXT,
  f2 TEXT,
  frein TEXT,
  prenom TEXT,
  phone TEXT,
  consent INTEGER NOT NULL DEFAULT 0,
  statut TEXT NOT NULL DEFAULT 'a_rappeler'
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  play_id INTEGER,
  stage TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(play_id) REFERENCES plays(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_events_play ON events(play_id);
CREATE INDEX IF NOT EXISTS idx_events_stage ON events(stage);
CREATE INDEX IF NOT EXISTS idx_plays_consent ON plays(consent);
`);

const playColumns = new Set(db.pragma('table_info(plays)').map((column) => column.name));
if (!playColumns.has('f3')) {
  db.exec('ALTER TABLE plays ADD COLUMN f3 TEXT');
}
