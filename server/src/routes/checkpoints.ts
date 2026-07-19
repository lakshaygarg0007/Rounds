import { Router } from "express";
import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../db/db";
import { getCaseById } from "../data/loadCases";
import { auditReasoning } from "../agents/reasoningAuditor";
import { validateBody } from "../middleware/validate";
import { rateLimit } from "../middleware/rateLimit";

export const checkpointsRouter = Router();

const checkpointSchema = z.object({
  checkpointId: z.string().min(1),
  studentDiagnosis: z.string().min(1).max(500),
  studentReasoning: z.string().min(1).max(4000),
});

checkpointsRouter.post(
  "/:sessionId/checkpoint",
  rateLimit({ windowMs: 5 * 60 * 1000, max: 60, message: "Too many checkpoint submissions - please slow down." }),
  validateBody(checkpointSchema),
  async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { checkpointId, studentDiagnosis, studentReasoning } = req.body as {
      checkpointId: string;
      studentDiagnosis: string;
      studentReasoning: string;
    };

    const session = db.prepare(`SELECT * FROM sessions WHERE id = ?`).get(sessionId) as
      | { id: string; case_id: string }
      | undefined;
    if (!session) return res.status(404).json({ error: "Unknown session" });

    const caseData = getCaseById(session.case_id);
    if (!caseData) return res.status(404).json({ error: "Unknown case for session" });

    const checkpoint = caseData.checkpoints.find((c) => c.id === checkpointId);
    if (!checkpoint) return res.status(404).json({ error: `Unknown checkpoint id: ${checkpointId}` });

    const audit = await auditReasoning({ caseData, checkpoint, studentDiagnosis, studentReasoning });

    db.prepare(
      `INSERT INTO checkpoint_results
        (id, session_id, checkpoint_id, student_diagnosis, student_reasoning, score, verdict, strengths_json, gaps_json, bias_flags_json, must_not_miss_considered, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      nanoid(),
      sessionId,
      checkpointId,
      studentDiagnosis,
      studentReasoning,
      audit.score,
      audit.verdict,
      JSON.stringify(audit.strengths),
      JSON.stringify(audit.gaps),
      JSON.stringify(audit.biasFlags),
      audit.mustNotMissConsidered ? 1 : 0,
      new Date().toISOString()
    );

    res.json(audit);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected error scoring checkpoint" });
  }
});
