export interface PublicCaseInfo {
  id: string;
  title: string;
  specialty: string;
  difficulty: "core" | "advanced";
  chiefComplaint: string;
  patient: { name: string; age: number; sex: "male" | "female" };
  setting: string;
}

export interface Vital {
  label: string;
  value: string;
  abnormal?: boolean;
}

export interface LabResult {
  id: string;
  name: string;
  value: string;
  normalRange: string;
  abnormal?: boolean;
}

export interface ImagingResult {
  id: string;
  name: string;
  findingSummary: string;
}

export interface TranscriptEntry {
  id: string;
  role: "assistant" | "user";
  text: string;
}

export interface ReasoningAudit {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  biasFlags: string[];
  mustNotMissConsidered: boolean;
  spokenFeedback: string;
}

export interface IllnessScriptCard {
  diseaseName: string;
  epidemiology: string;
  riskFactors: string[];
  timeline: string;
  keyDiscriminators: string[];
  mustNotMissReminder: string;
  mnemonic: string;
}

export interface PersonaOption {
  id: string;
  displayName: string;
  description: string;
}

export const PERSONA_OPTIONS: PersonaOption[] = [
  {
    id: "socratic",
    displayName: "Dr. Okafor — The Socratic Guide",
    description: "Layered follow-up questions. Never gives away the answer outright.",
  },
  {
    id: "rapidFire",
    displayName: "Dr. Reyes — Rapid-Fire Rounds",
    description: "Brisk, classic pimping-style pace. Keeps you on your toes.",
  },
  {
    id: "gentle",
    displayName: "Dr. Whitmore — The Gentle Mentor",
    description: "Warm and reassuring. Great for building confidence early on.",
  },
];
