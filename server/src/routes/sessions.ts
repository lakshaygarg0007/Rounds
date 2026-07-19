import { Router } from "express";
import { z } from "zod";
import { nanoid } from "nanoid";
import { getCaseById } from "../data/loadCases";
import { getPersona } from "../agents/personas";
import { buildSessionInstructions } from "../realtime/buildInstructions";
import { REALTIME_TOOLS } from "../realtime/tools";
import { config } from "../config";
import { db } from "../db/db";
import { toPublicCaseInfo } from "../types/case";
import { validateBody } from "../middleware/validate";
import { rateLimit } from "../middleware/rateLimit";

export const sessionsRouter = Router();

const startSessionSchema = z.object({
  caseId: z.string().min(1),
  personaId: z.string().min(1).optional(),
});

sessionsRouter.post(
  "/start",
  rateLimit({ windowMs: 5 * 60 * 1000, max: 15, message: "Too many session starts - please wait a few minutes." }),
  validateBody(startSessionSchema),
  async (req, res) => {
  try {
    const { caseId, personaId } = req.body as { caseId: string; personaId?: string };
    const caseData = getCaseById(caseId);
    if (!caseData) {
      return res.status(404).json({ error: `Unknown case id: ${caseId}` });
    }
    const persona = getPersona(personaId);
    const instructions = buildSessionInstructions(caseData, persona);

    const sessionConfig = {
      session: {
        type: "realtime",
        model: config.realtimeModel,
        instructions,
        audio: { output: { voice: persona.voice } },
        reasoning: { effort: config.realtimeReasoningEffort },
        tools: REALTIME_TOOLS,
        tool_choice: "auto",
      },
    };

    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sessionConfig),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Failed to mint realtime client secret:", response.status, errText);
      return res.status(502).json({ error: "Failed to start realtime session with OpenAI", detail: errText });
    }

    const data = (await response.json()) as { value: string; [key: string]: unknown };

    const sessionId = nanoid();
    db.prepare(`INSERT INTO sessions (id, case_id, persona_id, started_at) VALUES (?, ?, ?, ?)`).run(
      sessionId,
      caseData.id,
      persona.id,
      new Date().toISOString()
    );

    res.json({
      sessionId,
      clientSecret: data.value,
      publicCaseInfo: toPublicCaseInfo(caseData),
      persona: { id: persona.id, displayName: persona.displayName },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected error starting session" });
  }
});
