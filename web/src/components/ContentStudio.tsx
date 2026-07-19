import { useState } from "react";
import { motion } from "framer-motion";
import { generateCaseStream } from "../api";

const STAGES = [
  { id: "writer", label: "Case Writer" },
  { id: "factChecker", label: "Fact-Checker" },
  { id: "difficultyCalibrator", label: "Difficulty Calibrator" },
  { id: "fairnessQA", label: "Fairness QA" },
];

type StageStatus = "idle" | "running" | "done" | "error";

export function ContentStudio() {
  const [topic, setTopic] = useState("Acute pericarditis");
  const [specialty, setSpecialty] = useState("Internal Medicine");
  const [difficulty, setDifficulty] = useState<"core" | "advanced">("core");
  const [stageStatus, setStageStatus] = useState<Record<string, StageStatus>>({});
  const [stageResults, setStageResults] = useState<Record<string, any>>({});
  const [running, setRunning] = useState(false);
  const [finalResult, setFinalResult] = useState<any>(null);

  const run = async () => {
    setRunning(true);
    setFinalResult(null);
    setStageStatus({});
    setStageResults({});
    try {
      await generateCaseStream({ topic, specialty, difficulty }, (event) => {
        if (event.stage === "complete") {
          setFinalResult(event.result);
          return;
        }
        if (event.stage === "error") {
          setFinalResult({ error: (event.result as any)?.message ?? "Unknown error" });
          return;
        }
        setStageStatus((prev) => ({ ...prev, [event.stage]: event.status as StageStatus }));
        if (event.status === "done") {
          setStageResults((prev) => ({ ...prev, [event.stage]: event.result }));
        }
      });
    } catch (err) {
      console.error(err);
      setFinalResult({ error: "Failed to reach the content studio pipeline." });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-semibold mb-1">Content Studio</h1>
      <p className="text-slate-400 mb-8">
        Watch the Case Factory — a board of specialized agents — write and vet a brand new case, live.
      </p>

      <div className="grid sm:grid-cols-3 gap-3 mb-6">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic / diagnosis focus"
          className="rounded-xl bg-clinical-800 border border-clinical-600 px-3 py-2 text-sm"
        />
        <input
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          placeholder="Specialty"
          className="rounded-xl bg-clinical-800 border border-clinical-600 px-3 py-2 text-sm"
        />
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as "core" | "advanced")}
          className="rounded-xl bg-clinical-800 border border-clinical-600 px-3 py-2 text-sm"
        >
          <option value="core">Core</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <button
        onClick={run}
        disabled={running}
        className="px-6 py-3 rounded-xl bg-vital-teal text-clinical-900 font-semibold disabled:opacity-40 mb-10"
      >
        {running ? "Generating…" : "Generate new case"}
      </button>

      <div className="grid sm:grid-cols-4 gap-4 mb-8">
        {STAGES.map((stage, i) => {
          const st = stageStatus[stage.id] ?? "idle";
          return (
            <motion.div
              key={stage.id}
              animate={st === "running" ? { scale: [1, 1.03, 1] } : { scale: 1 }}
              transition={{ duration: 1, repeat: st === "running" ? Infinity : 0 }}
              className={`rounded-xl border p-4 text-center ${
                st === "done"
                  ? "border-vital-teal/50 bg-vital-teal/10"
                  : st === "running"
                  ? "border-vital-amber/50 bg-vital-amber/10"
                  : st === "error"
                  ? "border-vital-rose/50 bg-vital-rose/10"
                  : "border-clinical-600 bg-clinical-800"
              }`}
            >
              <div className="text-xs text-slate-400 mb-1">Agent {i + 1}</div>
              <div className="text-sm font-medium">{stage.label}</div>
              <div className="text-xs mt-2 uppercase tracking-wide text-slate-400">{st}</div>
            </motion.div>
          );
        })}
      </div>

      {finalResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-5 ${
            finalResult.error
              ? "border-vital-rose/40 bg-vital-rose/10"
              : finalResult.approved
              ? "border-vital-teal/40 bg-vital-teal/10"
              : "border-vital-amber/40 bg-vital-amber/10"
          }`}
        >
          {finalResult.error ? (
            <p>{finalResult.error}</p>
          ) : (
            <>
              <p className="font-medium mb-1">
                {finalResult.approved ? "✅ Approved and added to the case bank" : "⚠ Needs human review before use"}
              </p>
              <p className="text-sm text-slate-300">{finalResult.title}</p>
            </>
          )}
        </motion.div>
      )}

      {stageResults.factChecker?.issues?.length > 0 && (
        <div className="mt-4 text-sm text-vital-amber">Fact-checker flagged: {stageResults.factChecker.issues.join("; ")}</div>
      )}
      {stageResults.fairnessQA?.concerns?.length > 0 && (
        <div className="mt-2 text-sm text-vital-amber">Fairness QA flagged: {stageResults.fairnessQA.concerns.join("; ")}</div>
      )}
    </div>
  );
}
