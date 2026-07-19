import { ClinicalCase } from "../types/case";
import case001 from "./cases/case-001-chest-pain.json";
import case002 from "./cases/case-002-abdo-pain.json";
import case003 from "./cases/case-003-dyspnea.json";
import case004 from "./cases/case-004-ams.json";

const seedCases: ClinicalCase[] = [case001, case002, case003, case004] as unknown as ClinicalCase[];

const caseStore = new Map<string, ClinicalCase>();
for (const c of seedCases) {
  caseStore.set(c.id, c);
}

export function getAllCases(): ClinicalCase[] {
  return Array.from(caseStore.values());
}

export function getCaseById(id: string): ClinicalCase | undefined {
  return caseStore.get(id);
}

export function addGeneratedCase(c: ClinicalCase): void {
  caseStore.set(c.id, c);
}
