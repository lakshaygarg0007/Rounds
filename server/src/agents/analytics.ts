import { db } from "../db/db";

export interface BiasFingerprint {
  anchoring: number;
  premature_closure: number;
  confirmation_bias: number;
  availability_bias: number;
  totalCheckpoints: number;
}

export function computeBiasFingerprint(): BiasFingerprint {
  const rows = db.prepare(`SELECT bias_flags_json FROM checkpoint_results`).all() as { bias_flags_json: string }[];
  const fingerprint: BiasFingerprint = {
    anchoring: 0,
    premature_closure: 0,
    confirmation_bias: 0,
    availability_bias: 0,
    totalCheckpoints: rows.length,
  };
  for (const row of rows) {
    const flags: string[] = JSON.parse(row.bias_flags_json);
    for (const flag of flags) {
      if (flag === "anchoring" || flag === "premature_closure" || flag === "confirmation_bias" || flag === "availability_bias") {
        fingerprint[flag] += 1;
      }
    }
  }
  return fingerprint;
}

export function computeAverageScoreByCase(): Record<string, number> {
  const rows = db
    .prepare(
      `SELECT s.case_id as caseId, cr.score as score
       FROM checkpoint_results cr
       JOIN sessions s ON s.id = cr.session_id`
    )
    .all() as { caseId: string; score: number }[];

  const byCaseId: Record<string, number[]> = {};
  for (const row of rows) {
    byCaseId[row.caseId] = byCaseId[row.caseId] ?? [];
    byCaseId[row.caseId].push(row.score);
  }
  const avgByCaseId: Record<string, number> = {};
  for (const [caseId, scores] of Object.entries(byCaseId)) {
    avgByCaseId[caseId] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }
  return avgByCaseId;
}

export function getRecentSpecialties(caseIdToSpecialty: (id: string) => string | undefined, limit = 5): string[] {
  const rows = db.prepare(`SELECT case_id as caseId FROM sessions ORDER BY started_at DESC LIMIT ?`).all(limit) as {
    caseId: string;
  }[];
  return rows.map((r) => caseIdToSpecialty(r.caseId)).filter((s): s is string => !!s);
}

export function summarizeBiasFingerprint(fp: BiasFingerprint): string {
  if (fp.totalCheckpoints === 0) return "No checkpoints completed yet.";
  const parts: string[] = [];
  if (fp.anchoring > 0) parts.push(`anchoring bias flagged ${fp.anchoring}x`);
  if (fp.premature_closure > 0) parts.push(`premature closure flagged ${fp.premature_closure}x`);
  if (fp.confirmation_bias > 0) parts.push(`confirmation bias flagged ${fp.confirmation_bias}x`);
  if (fp.availability_bias > 0) parts.push(`availability bias flagged ${fp.availability_bias}x`);
  return parts.length > 0 ? parts.join(", ") : "No recurring bias patterns detected yet.";
}
