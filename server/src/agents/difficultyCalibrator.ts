import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface DifficultyCalibration {
  estimatedDifficulty: "core" | "advanced";
  matchesTarget: boolean;
  suggestedTweaks: string[];
}

const schema = {
  type: "object",
  properties: {
    estimatedDifficulty: { type: "string", enum: ["core", "advanced"] },
    matchesTarget: { type: "boolean" },
    suggestedTweaks: {
      type: "array",
      items: { type: "string" },
      description: "Concrete suggestions to raise or lower difficulty if it doesn't match the target",
    },
  },
  required: ["estimatedDifficulty", "matchesTarget", "suggestedTweaks"],
  additionalProperties: false,
};

export async function calibrateDifficulty(
  caseData: ClinicalCase,
  targetDifficulty: "core" | "advanced"
): Promise<DifficultyCalibration> {
  return callStructured<DifficultyCalibration>({
    model: config.models.terra,
    reasoningEffort: "medium",
    instructions:
      "You estimate the real difficulty of a clinical vignette for medical students: 'core' means a classic, high-yield, relatively textbook presentation; 'advanced' means an atypical presentation, more red herrings, or subtle findings that require more integration. Compare against the target difficulty.",
    input: `Target difficulty: ${targetDifficulty}\n\nCase:\n${JSON.stringify(caseData, null, 2)}`,
    schemaName: "difficulty_calibration",
    schema,
  });
}
