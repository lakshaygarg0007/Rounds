import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TopNav, View } from "./components/TopNav";
import { CaseSelect } from "./components/CaseSelect";
import { CaseView } from "./components/CaseView";
import { CaseSummary } from "./components/CaseSummary";
import { Dashboard } from "./components/Dashboard";
import { ContentStudio } from "./components/ContentStudio";
import { IllnessScriptCard } from "./types";

const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

export default function App() {
  const [view, setView] = useState<View>("home");
  const [activeCase, setActiveCase] = useState<{ caseId: string; personaId: string } | null>(null);
  const [summaryResult, setSummaryResult] = useState<{
    flashcard: IllnessScriptCard;
    summary: string;
    averageScore: number | null;
  } | null>(null);

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav view={view} onNavigate={setView} />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {view === "home" && (
            <motion.div key="home" {...pageTransition}>
              <CaseSelect
                onBegin={(caseId, personaId) => {
                  setActiveCase({ caseId, personaId });
                  setView("live");
                }}
              />
            </motion.div>
          )}

          {view === "live" && activeCase && (
            <motion.div key="live" {...pageTransition}>
              <CaseView
                caseId={activeCase.caseId}
                personaId={activeCase.personaId}
                onCaseEnded={(result) => {
                  setSummaryResult(result);
                  setView("summary");
                }}
                onExit={() => setView("home")}
              />
            </motion.div>
          )}

          {view === "summary" && summaryResult && (
            <motion.div key="summary" {...pageTransition}>
              <CaseSummary
                flashcard={summaryResult.flashcard}
                summary={summaryResult.summary}
                averageScore={summaryResult.averageScore}
                onDone={() => setView("home")}
              />
            </motion.div>
          )}

          {view === "dashboard" && (
            <motion.div key="dashboard" {...pageTransition}>
              <Dashboard />
            </motion.div>
          )}

          {view === "studio" && (
            <motion.div key="studio" {...pageTransition}>
              <ContentStudio />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <footer className="border-t border-clinical-600 px-6 py-4 text-center text-xs text-slate-500">
        Built with OpenAI Codex &amp; GPT-5.6 · Education track · Rounds is an educational simulation, not medical advice.
      </footer>
    </div>
  );
}
