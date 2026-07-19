import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";
import { nanoid } from "nanoid";

const vitalSchema = {
  type: "object",
  properties: {
    label: { type: "string" },
    value: { type: "string" },
    abnormal: { type: "boolean" },
  },
  required: ["label", "value", "abnormal"],
  additionalProperties: false,
};

const historyFactSchema = {
  type: "object",
  properties: { topic: { type: "string" }, detail: { type: "string" } },
  required: ["topic", "detail"],
  additionalProperties: false,
};

const examFindingSchema = {
  type: "object",
  properties: { finding: { type: "string" }, detail: { type: "string" } },
  required: ["finding", "detail"],
  additionalProperties: false,
};

const labSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    value: { type: "string" },
    normalRange: { type: "string" },
    abnormal: { type: "boolean" },
  },
  required: ["id", "name", "value", "normalRange", "abnormal"],
  additionalProperties: false,
};

const imagingSchema = {
  type: "object",
  properties: { id: { type: "string" }, name: { type: "string" }, findingSummary: { type: "string" } },
  required: ["id", "name", "findingSummary"],
  additionalProperties: false,
};

const differentialSchema = {
  type: "object",
  properties: {
    diagnosis: { type: "string" },
    likelihood: { type: "string", enum: ["high", "medium", "low"] },
    mustNotMiss: { type: "boolean" },
  },
  required: ["diagnosis", "likelihood", "mustNotMiss"],
  additionalProperties: false,
};

const checkpointSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    triggerHint: { type: "string" },
    prompt: { type: "string" },
    idealReasoning: { type: "string" },
  },
  required: ["id", "triggerHint", "prompt", "idealReasoning"],
  additionalProperties: false,
};

const twistSchema = {
  type: "object",
  properties: {
    triggerAfterCheckpointId: { type: "string" },
    newFinding: { type: "string" },
    effectOnReasoning: { type: "string" },
  },
  required: ["triggerAfterCheckpointId", "newFinding", "effectOnReasoning"],
  additionalProperties: false,
};

const caseSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    specialty: { type: "string" },
    difficulty: { type: "string", enum: ["core", "advanced"] },
    chiefComplaint: { type: "string" },
    patient: {
      type: "object",
      properties: {
        name: { type: "string" },
        age: { type: "integer" },
        sex: { type: "string", enum: ["male", "female"] },
      },
      required: ["name", "age", "sex"],
      additionalProperties: false,
    },
    setting: { type: "string" },
    vitals: { type: "array", items: vitalSchema, minItems: 4, maxItems: 6 },
    historyFacts: { type: "array", items: historyFactSchema, minItems: 5, maxItems: 10 },
    physicalExam: { type: "array", items: examFindingSchema, minItems: 2, maxItems: 6 },
    labs: { type: "array", items: labSchema, minItems: 2, maxItems: 6 },
    imaging: { type: "array", items: imagingSchema, minItems: 0, maxItems: 3 },
    differential: { type: "array", items: differentialSchema, minItems: 3, maxItems: 6 },
    groundTruthDiagnosis: { type: "string" },
    mustNotMiss: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 5 },
    teachingPoints: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 6 },
    checkpoints: { type: "array", items: checkpointSchema, minItems: 2, maxItems: 3 },
    twist: twistSchema,
    reference: { type: "string" },
  },
  required: [
    "title",
    "specialty",
    "difficulty",
    "chiefComplaint",
    "patient",
    "setting",
    "vitals",
    "historyFacts",
    "physicalExam",
    "labs",
    "imaging",
    "differential",
    "groundTruthDiagnosis",
    "mustNotMiss",
    "teachingPoints",
    "checkpoints",
    "twist",
    "reference",
  ],
  additionalProperties: false,
};

export async function writeCaseDraft(params: {
  topic: string;
  specialty: string;
  difficulty: "core" | "advanced";
}): Promise<ClinicalCase> {
  const draft = await callStructured<Omit<ClinicalCase, "id">>({
    model: config.models.sol,
    reasoningEffort: "high",
    instructions:
      "You are an experienced medical educator writing a new clinical vignette case for a Step 2 CK-style clinical reasoning simulator, in the same structured style as USMLE-style vignettes. Write clinically accurate, internally consistent cases with a clear ground-truth diagnosis and plausible must-not-miss mimics. Include a realistic 'twist' complication that forces reconsideration. This is for educational simulation only.",
    input: `Write a new case.\nTopic/diagnosis focus: ${params.topic}\nSpecialty: ${params.specialty}\nDifficulty: ${params.difficulty}`,
    schemaName: "clinical_case_draft",
    schema: caseSchema,
  });

  return { id: `case-gen-${nanoid(8)}`, ...draft };
}
