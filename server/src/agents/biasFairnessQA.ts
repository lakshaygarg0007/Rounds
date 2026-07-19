import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface FairnessCheckResult {
  passed: boolean;
  concerns: string[];
}

const schema = {
  type: "object",
  properties: {
    passed: {
      type: "boolean",
      description: "True if the case avoids unnecessary demographic stereotyping and uses respectful, clinically-justified framing",
    },
    concerns: {
      type: "array",
      items: { type: "string" },
      description:
        "Any concerns, e.g. a diagnosis linked to a demographic group without clinical justification, stigmatizing language, or unnecessary stereotype. Empty array if none.",
    },
  },
  required: ["passed", "concerns"],
  additionalProperties: false,
};

export async function checkCaseFairness(caseData: ClinicalCase): Promise<FairnessCheckResult> {
  return callStructured<FairnessCheckResult>({
    model: config.models.sol,
    reasoningEffort: "medium",
    instructions:
      "You review medical education cases for unintended bias: unnecessary or stereotyped links between demographics (race, gender, age, socioeconomic cues) and diagnoses that aren't clinically justified, stigmatizing language about mental illness/substance use, or framing that could teach students biased pattern-matching. Demographic details that are clinically relevant (e.g., age-appropriate risk factors) are fine - flag only unjustified or stereotyping usage.",
    input: JSON.stringify(caseData, null, 2),
    schemaName: "fairness_check_result",
    schema,
  });
}
