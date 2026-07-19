import { motion } from "framer-motion";
import { IllnessScriptCard } from "../types";

interface Props {
  flashcard: IllnessScriptCard;
  summary: string;
  averageScore: number | null;
  onDone: () => void;
}

export function CaseSummary({ flashcard, summary, averageScore, onDone }: Props) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-semibold mb-2">Case complete</h1>
        <p className="text-slate-400 mb-6">{summary}</p>

        {averageScore !== null && (
          <div className="mb-8 flex items-center gap-3">
            <div className="text-4xl font-bold text-vital-teal">{averageScore}</div>
            <div className="text-sm text-slate-400">average reasoning score across checkpoints</div>
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, rotateX: -90 }}
        animate={{ opacity: 1, rotateX: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ transformPerspective: 1000 }}
        className="rounded-2xl border border-vital-teal/30 bg-clinical-800 p-6"
      >
        <span className="text-xs uppercase tracking-widest text-vital-teal">Illness Script — New Flashcard</span>
        <h2 className="text-xl font-semibold mb-3 mt-1">{flashcard.diseaseName}</h2>
        <div className="space-y-3 text-sm">
          <p>
            <span className="text-slate-400">Epidemiology: </span>
            {flashcard.epidemiology}
          </p>
          <p>
            <span className="text-slate-400">Timeline: </span>
            {flashcard.timeline}
          </p>
          <div>
            <span className="text-slate-400">Risk factors: </span>
            <ul className="list-disc list-inside text-slate-200 mt-1">
              {flashcard.riskFactors.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <div>
            <span className="text-slate-400">Key discriminators: </span>
            <ul className="list-disc list-inside text-slate-200 mt-1">
              {flashcard.keyDiscriminators.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <p className="rounded-lg bg-vital-rose/10 border border-vital-rose/30 px-3 py-2 text-vital-rose">
            ⚠ {flashcard.mustNotMissReminder}
          </p>
          <p className="italic text-slate-400">Mnemonic: {flashcard.mnemonic}</p>
        </div>
      </motion.div>

      <button onClick={onDone} className="mt-8 px-6 py-3 rounded-xl bg-vital-teal text-clinical-900 font-semibold">
        Back to cases
      </button>
    </div>
  );
}
