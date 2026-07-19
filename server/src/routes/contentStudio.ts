import { Router } from "express";
import { z } from "zod";
import { db } from "../db/db";
import { writeCaseDraft } from "../agents/caseWriterAgent";
import { factCheckCase } from "../agents/factCheckerAgent";
import { calibrateDifficulty } from "../agents/difficultyCalibrator";
import { checkCaseFairness } from "../agents/biasFairnessQA";
import { addGeneratedCase } from "../data/loadCases";
import { validateBody } from "../middleware/validate";
import { rateLimit } from "../middleware/rateLimit";

export const contentStudioRouter = Router();

const generateCaseSchema = z.object({
  topic: z.string().min(1).max(200),
  specialty: z.string().min(1).max(120),
  difficulty: z.enum(["core", "advanced"]),
});

/**
 * The "Case Factory" pipeline: Writer -> Fact-Checker -> Difficulty Calibrator -> Fairness QA.
 * Streams progress as Server-Sent Events so the UI can show each agent working in real time.
 */
contentStudioRouter.post(
  "/generate",
  rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 6,
    message: "Too many case-generation requests - please wait a bit before generating more.",
  }),
  validateBody(generateCaseSchema),
  async (req, res) => {
  const { topic, specialty, difficulty } = req.body as {
    topic: string;
    specialty: string;
    difficulty: "core" | "advanced";
  };

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const send = (event: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    send({ stage: "writer", status: "running" });
    const caseDraft = await writeCaseDraft({ topic, specialty, difficulty });
    send({ stage: "writer", status: "done", result: caseDraft });

    send({ stage: "factChecker", status: "running" });
    const factCheck = await factCheckCase(caseDraft);
    send({ stage: "factChecker", status: "done", result: factCheck });

    send({ stage: "difficultyCalibrator", status: "running" });
    const calibration = await calibrateDifficulty(caseDraft, difficulty);
    send({ stage: "difficultyCalibrator", status: "done", result: calibration });

    send({ stage: "fairnessQA", status: "running" });
    const fairness = await checkCaseFairness(caseDraft);
    send({ stage: "fairnessQA", status: "done", result: fairness });

    const approved = factCheck.approved && fairness.passed;

    db.prepare(
      `INSERT INTO generated_cases (id, case_json, approved, fact_check_issues_json, bias_check_issues_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      caseDraft.id,
      JSON.stringify(caseDraft),
      approved ? 1 : 0,
      JSON.stringify(factCheck.issues),
      JSON.stringify(fairness.concerns),
      new Date().toISOString()
    );

    if (approved) {
      addGeneratedCase(caseDraft);
    }

    send({ stage: "complete", status: "done", result: { approved, caseId: caseDraft.id, title: caseDraft.title } });
  } catch (err) {
    console.error(err);
    send({ stage: "error", status: "error", result: { message: (err as Error).message } });
  } finally {
    res.end();
  }
});
