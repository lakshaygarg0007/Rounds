import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface FactCheckResult {
  approved: boolean;
  issues: string[];
  confidenceNote: string;
}

const schema = {
  type: "object",
  properties: {
    approved: {
      type: "boolean",
      description: "True only if the case is clinically coherent and reasonably accurate for educational use",
    },
    issues: {
      type: "array",
      items: { type: "string" },
      description: "Any factual inconsistencies, implausible combinations, or errors found. Empty array if none.",
    },
    confidenceNote: {
      type: "string",
      description:
        "One sentence noting any residual uncertainty, since this is an AI-generated case that should still get human review before wide use",
    },
  },
  required: ["approved", "issues", "confidenceNote"],
  additionalProperties: false,
};

export async function factCheckCase(caseData: ClinicalCase): Promise<FactCheckResult> {
  return callStructured<FactCheckResult>({
    model: config.models.sol,
    reasoningEffort: "high",
    instructions:
      "You are a rigorous clinical fact-checker reviewing an AI-generated medical education case before it is shown to students. Check for: internally inconsistent vitals/labs/history, an implausible or medically incorrect diagnosis-to-findings mapping, missing must-not-miss diagnoses that the presentation should raise, and unsafe or misleading teaching points. Be skeptical and thorough.",
    input: JSON.stringify(caseData, null, 2),
    schemaName: "fact_check_result",
    schema,
  });
}
