import { ClinicalCase } from "../types/case";
import { callStructured } from "./structuredCall";
import { config } from "../config";

export interface IllnessScriptCard {
  diseaseName: string;
  epidemiology: string;
  riskFactors: string[];
  timeline: string;
  keyDiscriminators: string[];
  mustNotMissReminder: string;
  mnemonic: string;
}

const schema = {
  type: "object",
  properties: {
    diseaseName: { type: "string" },
    epidemiology: { type: "string", description: "Who typically gets this - one or two sentences" },
    riskFactors: { type: "array", items: { type: "string" } },
    timeline: { type: "string", description: "Typical onset/progression pattern" },
    keyDiscriminators: {
      type: "array",
      items: { type: "string" },
      description: "Findings that distinguish this from its main mimics",
    },
    mustNotMissReminder: { type: "string", description: "One sentence on the most dangerous mimic to never miss" },
    mnemonic: { type: "string", description: "A short, memorable mnemonic or memory hook for this disease" },
  },
  required: [
    "diseaseName",
    "epidemiology",
    "riskFactors",
    "timeline",
    "keyDiscriminators",
    "mustNotMissReminder",
    "mnemonic",
  ],
  additionalProperties: false,
};

export async function generateIllnessScript(caseData: ClinicalCase): Promise<IllnessScriptCard> {
  return callStructured<IllnessScriptCard>({
    model: config.models.luna,
    reasoningEffort: "low",
    instructions:
      "You turn a completed clinical case into a concise 'illness script' flashcard for spaced-repetition study, in the style top medical students use (like an Anki card). Be concrete and high-yield, not generic.",
    input: `Case: ${caseData.title}\nDiagnosis: ${caseData.groundTruthDiagnosis}\nMust-not-miss mimics: ${caseData.mustNotMiss.join(
      ", "
    )}\nTeaching points: ${caseData.teachingPoints.join(" | ")}`,
    schemaName: "illness_script",
    schema,
  });
}
