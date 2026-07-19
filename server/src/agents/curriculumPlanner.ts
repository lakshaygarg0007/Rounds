import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface CurriculumRecommendation {
  recommendedCaseId: string;
  rationale: string;
}

const schema = {
  type: "object",
  properties: {
    recommendedCaseId: { type: "string" },
    rationale: { type: "string", description: "One or two sentences explaining why this case targets the student's weakest area" },
  },
  required: ["recommendedCaseId", "rationale"],
  additionalProperties: false,
};

export async function recommendNextCase(params: {
  availableCases: ClinicalCase[];
  biasFingerprintSummary: string;
  recentSpecialties: string[];
}): Promise<CurriculumRecommendation> {
  const { availableCases, biasFingerprintSummary, recentSpecialties } = params;
  return callStructured<CurriculumRecommendation>({
    model: config.models.terra,
    reasoningEffort: "medium",
    instructions:
      "You are a curriculum planning agent for a medical student's personalized study plan. Pick the single best next case for the student from the available list, based on their recent performance patterns and gaps. Prefer variety in specialty unless a specific gap justifies repetition.",
    input: `Student's recent bias/gap pattern: ${biasFingerprintSummary}\nSpecialties recently practiced: ${
      recentSpecialties.join(", ") || "none yet"
    }\n\nAvailable cases:\n${availableCases
      .map((c) => `- id: ${c.id}, title: ${c.title}, specialty: ${c.specialty}, mustNotMiss: ${c.mustNotMiss.join("/")}`)
      .join("\n")}`,
    schemaName: "curriculum_recommendation",
    schema,
  });
}
