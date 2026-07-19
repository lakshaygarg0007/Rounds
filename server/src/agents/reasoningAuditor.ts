import { ClinicalCase, Checkpoint } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface ReasoningAudit {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  biasFlags: ("anchoring" | "premature_closure" | "confirmation_bias" | "availability_bias" | "none")[];
  mustNotMissConsidered: boolean;
  spokenFeedback: string;
}

const schema = {
  type: "object",
  properties: {
    score: { type: "integer", description: "0-100 quality score for this reasoning checkpoint" },
    verdict: { type: "string", description: "One short sentence overall verdict" },
    strengths: { type: "array", items: { type: "string" }, description: "What the student reasoned well" },
    gaps: { type: "array", items: { type: "string" }, description: "What the student missed or reasoned poorly" },
    biasFlags: {
      type: "array",
      items: {
        type: "string",
        enum: ["anchoring", "premature_closure", "confirmation_bias", "availability_bias", "none"],
      },
      description: "Cognitive biases detected in this reasoning, or ['none']",
    },
    mustNotMissConsidered: {
      type: "boolean",
      description: "Whether the student explicitly considered the case's must-not-miss diagnoses",
    },
    spokenFeedback: {
      type: "string",
      description: "A short, natural, spoken-style reaction (1-3 sentences) the attending can say out loud in response",
    },
  },
  required: ["score", "verdict", "strengths", "gaps", "biasFlags", "mustNotMissConsidered", "spokenFeedback"],
  additionalProperties: false,
};

export async function auditReasoning(params: {
  caseData: ClinicalCase;
  checkpoint: Checkpoint;
  studentDiagnosis: string;
  studentReasoning: string;
}): Promise<ReasoningAudit> {
  const { caseData, checkpoint, studentDiagnosis, studentReasoning } = params;

  return callStructured<ReasoningAudit>({
    model: config.models.sol,
    reasoningEffort: "high",
    instructions:
      "You are a meticulous clinical reasoning auditor for medical education. You evaluate a medical student's diagnostic reasoning at one checkpoint in a simulated case. Judge the QUALITY of their reasoning process, not merely whether their final diagnosis label is correct. Be specific and fair. Only flag a cognitive bias when it is clearly present - do not force a bias flag if the reasoning is sound.",
    input: `Case: ${caseData.title}
Ground truth diagnosis: ${caseData.groundTruthDiagnosis}
Must-not-miss diagnoses for this case: ${caseData.mustNotMiss.join(", ")}
Checkpoint question asked: "${checkpoint.prompt}"
Ideal reasoning for this checkpoint: ${checkpoint.idealReasoning}

Student's stated diagnosis: ${studentDiagnosis}
Student's stated reasoning: ${studentReasoning}`,
    schemaName: "reasoning_audit",
    schema,
  });
}
