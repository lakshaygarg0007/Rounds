import { writeCaseDraft } from "../agents/caseWriterAgent";
import { factCheckCase } from "../agents/factCheckerAgent";
import { checkCaseFairness } from "../agents/biasFairnessQA";
import { addGeneratedCase } from "../data/loadCases";
import { db } from "../db/db";

const TOPICS: { topic: string; specialty: string; difficulty: "core" | "advanced" }[] = [
  { topic: "Acute pericarditis", specialty: "Cardiology", difficulty: "core" },
  { topic: "Diabetic ketoacidosis", specialty: "Endocrinology", difficulty: "core" },
  { topic: "Community-acquired pneumonia", specialty: "Pulmonology", difficulty: "core" },
  { topic: "Acute appendicitis", specialty: "General Surgery", difficulty: "core" },
  { topic: "Bacterial meningitis", specialty: "Neurology / Infectious Disease", difficulty: "advanced" },
  { topic: "Acute ischemic stroke", specialty: "Neurology", difficulty: "advanced" },
];

let nextTopicIndex = 0;

async function runOnce(): Promise<void> {
  const pick = TOPICS[nextTopicIndex % TOPICS.length];
  nextTopicIndex += 1;
  console.log(`[case-factory] Background generation starting: ${pick.topic}`);

  try {
    const draft = await writeCaseDraft(pick);
    const [factCheck, fairness] = await Promise.all([factCheckCase(draft), checkCaseFairness(draft)]);
    const approved = factCheck.approved && fairness.passed;

    db.prepare(
      `INSERT INTO generated_cases (id, case_json, approved, fact_check_issues_json, bias_check_issues_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      draft.id,
      JSON.stringify(draft),
      approved ? 1 : 0,
      JSON.stringify(factCheck.issues),
      JSON.stringify(fairness.concerns),
      new Date().toISOString()
    );

    if (approved) {
      addGeneratedCase(draft);
      console.log(`[case-factory] Approved and published: "${draft.title}"`);
    } else {
      console.log(`[case-factory] Generated but held for human review: "${draft.title}"`);
    }
  } catch (err) {
    console.error("[case-factory] Background generation failed:", err);
  }
}

/**
 * Opt-in, always-on background content pipeline - the "Case Factory" running on a schedule
 * instead of only on-demand. Disabled unless CASE_FACTORY_AUTO_INTERVAL_MINUTES is set, since
 * every run spends real OpenAI API credits.
 */
export function startCaseFactoryScheduler(): void {
  const intervalMinutes = Number(process.env.CASE_FACTORY_AUTO_INTERVAL_MINUTES ?? 0);
  if (!intervalMinutes || intervalMinutes <= 0) {
    console.log("[case-factory] Background scheduler disabled (set CASE_FACTORY_AUTO_INTERVAL_MINUTES to enable)");
    return;
  }
  console.log(`[case-factory] Background scheduler enabled - generating a new case every ${intervalMinutes} minute(s)`);
  setInterval(() => void runOnce(), intervalMinutes * 60 * 1000);
}
