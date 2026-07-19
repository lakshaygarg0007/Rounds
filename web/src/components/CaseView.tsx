import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PatientBanner } from "./PatientBanner";
import { VitalsStrip } from "./VitalsStrip";
import { FindingsPanel } from "./FindingsPanel";
import { Transcript } from "./Transcript";
import { VoiceOrb } from "./VoiceOrb";
import { useRealtimeSession } from "../realtime/useRealtimeSession";
import { startSession, submitCheckpoint, endCase } from "../api";
import { IllnessScriptCard, ImagingResult, LabResult, PublicCaseInfo, ReasoningAudit, TranscriptEntry, Vital } from "../types";

interface Props {
  caseId: string;
  personaId: string;
  onCaseEnded: (result: { flashcard: IllnessScriptCard; summary: string; averageScore: number | null }) => void;
  onExit: () => void;
}

export function CaseView({ caseId, personaId, onCaseEnded, onExit }: Props) {
  const { connect, disconnect, sendText, status } = useRealtimeSession();
  const [caseInfo, setCaseInfo] = useState<PublicCaseInfo | null>(null);
  const [vitals, setVitals] = useState<Vital[]>([]);
  const [labs, setLabs] = useState<LabResult[]>([]);
  const [imaging, setImaging] = useState<ImagingResult[]>([]);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [lastAudit, setLastAudit] = useState<ReasoningAudit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [textInput, setTextInput] = useState("");
  const [attempt, setAttempt] = useState(0);
  const sessionIdRef = useRef<string | null>(null);
  const startedForAttemptRef = useRef<number | null>(null);

  useEffect(() => {
    if (startedForAttemptRef.current === attempt) return;
    startedForAttemptRef.current = attempt;

    setError(null);
    setCaseInfo(null);
    setVitals([]);
    setLabs([]);
    setImaging([]);
    setTranscript([]);
    setLastAudit(null);

    let cancelled = false;

    (async () => {
      try {
        const session = await startSession(caseId, personaId);
        if (cancelled) return;
        sessionIdRef.current = session.sessionId;
        setCaseInfo(session.publicCaseInfo);

        await connect(session.clientSecret, {
          onRevealVitals: (v) => setVitals(v),
          onRevealLab: (lab) => lab && setLabs((prev) => [...prev, lab]),
          onRevealImaging: (img) => img && setImaging((prev) => [...prev, img]),
          onTranscript: (entry) => setTranscript((prev) => [...prev, entry]),
          onCheckpoint: async (args) => {
            const audit = await submitCheckpoint(sessionIdRef.current!, args);
            setLastAudit(audit);
            return audit;
          },
          onEndCase: async (args) => {
            const result = await endCase(sessionIdRef.current!, args.summary);
            onCaseEnded(result);
            return result;
          },
        });
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError(
          "Could not start the voice session. Check that server/.env has a valid OPENAI_API_KEY, the server is running, and microphone access is allowed."
        );
      }
    })();

    return () => {
      cancelled = true;
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, personaId, attempt]);

  const handleSendText = () => {
    const value = textInput.trim();
    if (!value) return;
    setTranscript((prev) => [...prev, { id: `local-${Date.now()}`, role: "user", text: value }]);
    sendText(value);
    setTextInput("");
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center px-6">
        <p className="text-vital-rose mb-4">{error}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="px-4 py-2 rounded-xl bg-vital-teal text-clinical-900 font-semibold"
          >
            Try again
          </button>
          <button onClick={onExit} className="px-4 py-2 rounded-xl border border-clinical-600">
            Back to cases
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onExit} className="text-sm text-slate-400 hover:text-slate-200">
          ← Exit encounter
        </button>
        <div className="flex items-center gap-3">
          {(status === "error" || status === "closed") && caseInfo && (
            <button
              onClick={() => setAttempt((a) => a + 1)}
              className="text-xs px-3 py-1.5 rounded-full border border-vital-rose/40 text-vital-rose hover:bg-vital-rose/10 transition-colors"
            >
              Connection lost — Reconnect
            </button>
          )}
          <VoiceOrb status={status} />
        </div>
      </div>

      {!caseInfo ? (
        <div className="text-slate-500">Setting up the encounter…</div>
      ) : (
        <div className="grid lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <PatientBanner caseInfo={caseInfo} />
            <VitalsStrip vitals={vitals} />
            <FindingsPanel labs={labs} imaging={imaging} />
          </div>
          <div className="lg:col-span-3 h-[65vh] flex flex-col gap-3">
            {!transcript.some((t) => t.role === "user") && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border border-vital-teal/30 bg-vital-teal/5 px-4 py-2 text-sm text-slate-300"
              >
                💡 Just talk naturally — ask about her symptoms, request vitals, or order a lab. The attending narrates
                results as you go and will ask for your reasoning along the way.
              </motion.div>
            )}
            <div className="flex-1 min-h-0">
              <Transcript entries={transcript} />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendText();
              }}
              className="flex gap-2"
            >
              <input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Prefer typing? Ask your question here…"
                className="flex-1 rounded-xl bg-clinical-700/50 border border-clinical-600 px-3 py-2 text-sm placeholder:text-slate-500 focus:outline-none focus:border-vital-teal/50"
              />
              <button
                type="submit"
                disabled={status !== "connected"}
                className="px-4 py-2 rounded-xl bg-vital-teal/15 text-vital-teal text-sm font-medium disabled:opacity-40 hover:bg-vital-teal/25 transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      <AnimatePresence>
        {lastAudit && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="fixed bottom-6 right-6 max-w-sm rounded-2xl border border-vital-teal/40 bg-clinical-800 p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wide text-slate-400">Reasoning checkpoint</span>
              <span className="text-lg font-bold text-vital-teal">{lastAudit.score}</span>
            </div>
            <p className="text-sm text-slate-200 mb-2">{lastAudit.verdict}</p>
            <div className="text-xs mb-2">
              {lastAudit.mustNotMissConsidered ? (
                <span className="text-vital-teal">✅ Considered must-not-miss diagnoses</span>
              ) : (
                <span className="text-vital-amber">⚠️ Didn't explicitly rule out must-not-miss diagnoses</span>
              )}
            </div>
            {lastAudit.biasFlags.filter((b) => b !== "none").length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {lastAudit.biasFlags
                  .filter((b) => b !== "none")
                  .map((b) => (
                    <span key={b} className="text-[10px] uppercase rounded-full px-2 py-0.5 bg-vital-rose/20 text-vital-rose">
                      {b.replace("_", " ")}

                    </span>
                  ))}
              </div>
            )}
            <button onClick={() => setLastAudit(null)} className="text-xs text-slate-500 hover:text-slate-300">
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
