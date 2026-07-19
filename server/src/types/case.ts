export interface Vital {
  label: string;
  value: string;
  abnormal?: boolean;
}

export interface HistoryFact {
  topic: string;
  detail: string;
}

export interface ExamFinding {
  finding: string;
  detail: string;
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

export interface DifferentialItem {
  diagnosis: string;
  likelihood: "high" | "medium" | "low";
  mustNotMiss?: boolean;
}

export interface Checkpoint {
  id: string;
  triggerHint: string;
  prompt: string;
  idealReasoning: string;
}

export interface Twist {
  triggerAfterCheckpointId: string;
  newFinding: string;
  effectOnReasoning: string;
}

export interface ClinicalCase {
  id: string;
  title: string;
  specialty: string;
  difficulty: "core" | "advanced";
  chiefComplaint: string;
  patient: { name: string; age: number; sex: "male" | "female" };
  setting: string;
  vitals: Vital[];
  historyFacts: HistoryFact[];
  physicalExam: ExamFinding[];
  labs: LabResult[];
  imaging: ImagingResult[];
  differential: DifferentialItem[];
  groundTruthDiagnosis: string;
  mustNotMiss: string[];
  teachingPoints: string[];
  checkpoints: Checkpoint[];
  twist?: Twist;
  reference: string;
}

/** What the browser is allowed to see before/while a case is in progress - no answer key. */
export interface PublicCaseInfo {
  id: string;
  title: string;
  specialty: string;
  difficulty: "core" | "advanced";
  chiefComplaint: string;
  patient: { name: string; age: number; sex: "male" | "female" };
  setting: string;
}

export function toPublicCaseInfo(c: ClinicalCase): PublicCaseInfo {
  const { id, title, specialty, difficulty, chiefComplaint, patient, setting } = c;
  return { id, title, specialty, difficulty, chiefComplaint, patient, setting };
}
