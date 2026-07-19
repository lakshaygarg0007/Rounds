import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { config } from "../config";

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Uses Node's built-in SQLite module (no native compilation needed - important on
// platforms like Windows ARM64 where prebuilt native addons often aren't available).
export const db = new DatabaseSync(config.dbPath);
db.exec("PRAGMA journal_mode = WAL;");

db.exec(`
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  persona_id TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  final_summary TEXT
);

CREATE TABLE IF NOT EXISTS checkpoint_results (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  checkpoint_id TEXT NOT NULL,
  student_diagnosis TEXT NOT NULL,
  student_reasoning TEXT NOT NULL,
  score INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  strengths_json TEXT NOT NULL,
  gaps_json TEXT NOT NULL,
  bias_flags_json TEXT NOT NULL,
  must_not_miss_considered INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS illness_scripts (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  disease_name TEXT NOT NULL,
  card_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS generated_cases (
  id TEXT PRIMARY KEY,
  case_json TEXT NOT NULL,
  approved INTEGER NOT NULL,
  fact_check_issues_json TEXT,
  bias_check_issues_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_checkpoint_results_session_id ON checkpoint_results(session_id);
CREATE INDEX IF NOT EXISTS idx_illness_scripts_session_id ON illness_scripts(session_id);
CREATE INDEX IF NOT EXISTS idx_sessions_case_id ON sessions(case_id);
`);
