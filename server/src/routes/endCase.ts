import { Router } from "express";
import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../db/db";
import { getCaseById } from "../data/loadCases";
import { generateIllnessScript } from "../agents/illnessScriptAgent";
import { validateBody } from "../middleware/validate";
import { rateLimit } from "../middleware/rateLimit";

export const endCaseRouter = Router();

const endCaseSchema = z.object({
  summary: z.string().max(4000).optional().default(""),
});

endCaseRouter.post(
  "/:sessionId/end",
  rateLimit({ windowMs: 5 * 60 * 1000, max: 30, message: "Too many end-of-case requests - please slow down." }),
  validateBody(endCaseSchema),
  async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { summary } = req.body as { summary: string };

    const session = db.prepare(`SELECT * FROM sessions WHERE id = ?`).get(sessionId) as
      | { id: string; case_id: string }
      | undefined;
    if (!session) return res.status(404).json({ error: "Unknown session" });

    const caseData = getCaseById(session.case_id);
    if (!caseData) return res.status(404).json({ error: "Unknown case for session" });

    const flashcard = await generateIllnessScript(caseData);

    db.prepare(`UPDATE sessions SET ended_at = ?, final_summary = ? WHERE id = ?`).run(
      new Date().toISOString(),
      summary ?? "",
      sessionId
    );

    db.prepare(
      `INSERT INTO illness_scripts (id, session_id, case_id, disease_name, card_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(nanoid(), sessionId, caseData.id, flashcard.diseaseName, JSON.stringify(flashcard), new Date().toISOString());

    const checkpointResults = db.prepare(`SELECT score FROM checkpoint_results WHERE session_id = ?`).all(sessionId) as {
      score: number;
    }[];
    const averageScore =
      checkpointResults.length > 0
        ? Math.round(checkpointResults.reduce((a, b) => a + b.score, 0) / checkpointResults.length)
        : null;

    res.json({ flashcard, summary, averageScore });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected error ending case" });
  }
});
