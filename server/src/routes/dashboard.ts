import { Router } from "express";
import { db } from "../db/db";
import { getAllCases, getCaseById } from "../data/loadCases";
import {
  computeBiasFingerprint,
  computeAverageScoreByCase,
  getRecentSpecialties,
  summarizeBiasFingerprint,
} from "../agents/analytics";
import { recommendNextCase } from "../agents/curriculumPlanner";

export const dashboardRouter = Router();

dashboardRouter.get("/", async (_req, res) => {
  try {
    const fingerprint = computeBiasFingerprint();
    const avgScoreByCase = computeAverageScoreByCase();
    const recentSpecialties = getRecentSpecialties((id) => getCaseById(id)?.specialty);

    const flashcards = db
      .prepare(
        `SELECT case_id as caseId, disease_name as diseaseName, card_json as cardJson, created_at as createdAt FROM illness_scripts ORDER BY created_at DESC`
      )
      .all() as { caseId: string; diseaseName: string; cardJson: string; createdAt: string }[];

    const sessionsCompleted = db.prepare(`SELECT COUNT(*) as count FROM sessions WHERE ended_at IS NOT NULL`).get() as {
      count: number;
    };

    let recommendation = null;
    const availableCases = getAllCases();
    if (availableCases.length > 0) {
      try {
        recommendation = await recommendNextCase({
          availableCases,
          biasFingerprintSummary: summarizeBiasFingerprint(fingerprint),
          recentSpecialties,
        });
      } catch (err) {
        console.error("Curriculum planner failed, skipping recommendation:", err);
      }
    }

    res.json({
      biasFingerprint: fingerprint,
      biasFingerprintSummary: summarizeBiasFingerprint(fingerprint),
      averageScoreByCase: avgScoreByCase,
      sessionsCompleted: sessionsCompleted.count,
      flashcards: flashcards.map((f) => ({ ...f, card: JSON.parse(f.cardJson) })),
      recommendation,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected error building dashboard" });
  }
});
