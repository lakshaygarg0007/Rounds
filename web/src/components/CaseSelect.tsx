import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PublicCaseInfo, PERSONA_OPTIONS } from "../types";
import { fetchCases } from "../api";

const SPECIALTY_ICONS: { match: string; icon: string }[] = [
  { match: "OB-GYN", icon: "🤰" },
  { match: "Emergency", icon: "🚑" },
  { match: "Internal Medicine", icon: "🩺" },
];

function iconFor(specialty: string): string {
  return SPECIALTY_ICONS.find((s) => specialty.includes(s.match))?.icon ?? "🏥";
}

const FEATURE_PILLS = ["🎙️ Voice-based encounters", "🧠 Reasoning-first grading", "📊 Bias fingerprint", "🏭 Self-expanding case bank"];

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5 animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-3 w-24 rounded bg-clinical-700" />
        <div className="h-4 w-12 rounded-full bg-clinical-700" />
      </div>
      <div className="h-5 w-3/4 rounded bg-clinical-700 mb-2" />
      <div className="h-3 w-full rounded bg-clinical-700 mb-2" />
      <div className="h-3 w-1/2 rounded bg-clinical-700" />
    </div>
  );
}

export function CaseSelect({ onBegin }: { onBegin: (caseId: string, personaId: string) => void }) {
  const [cases, setCases] = useState<PublicCaseInfo[]>([]);
  const [selectedCase, setSelectedCase] = useState<string | null>(null);
  const [personaId, setPersonaId] = useState(PERSONA_OPTIONS[0].id);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCases()
      .then((data) => {
        setCases(data);
        if (data.length > 0) setSelectedCase(data[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-clinical-600 bg-gradient-to-br from-clinical-800 via-clinical-800 to-clinical-700 px-6 py-8 sm:px-10 sm:py-10 mb-10"
      >
        <svg className="pointer-events-none absolute -right-8 -top-8 h-56 w-56 text-vital-teal/10" viewBox="0 0 200 200" fill="none">
          <path
            d="M0 100 H60 L75 40 L95 160 L115 20 L130 100 H200"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-vital-teal/30 bg-vital-teal/10 px-3 py-1 text-xs font-medium text-vital-teal mb-4">
          🏆 OpenAI Codex Hackathon — Education Track
        </span>

        <h1 className="text-3xl sm:text-4xl font-semibold mb-3 max-w-2xl">
          The Socratic mentor every med student wishes they had at 2am.
        </h1>
        <p className="text-slate-400 max-w-xl mb-5">
          Rounds runs live, voice-based patient encounters that grade your <em>reasoning</em> — not just your final
          answer — then turns every case into a flashcard and tracks your cognitive blind spots over time.
        </p>

        <div className="flex flex-wrap gap-2">
          {FEATURE_PILLS.map((f) => (
            <span key={f} className="text-xs rounded-full px-3 py-1.5 bg-clinical-700/70 border border-clinical-600 text-slate-300">
              {f}
            </span>
          ))}
        </div>
      </motion.div>

      <div className="flex items-center gap-2 mb-1">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-vital-teal/20 text-[11px] font-semibold text-vital-teal">
          1
        </span>
        <h2 className="text-xl font-semibold">Choose a case</h2>
      </div>
      <p className="text-slate-400 mb-6 ml-7">Pick a patient encounter to begin rounding.</p>

      <div className="grid sm:grid-cols-2 gap-4 mb-10">
        {loading && Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}

        {!loading &&
          cases.map((c) => (
            <motion.button
              key={c.id}
              onClick={() => setSelectedCase(c.id)}
              whileHover={{ y: -2 }}
              className={`text-left rounded-2xl border p-5 transition-colors ${
                selectedCase === c.id
                  ? "border-vital-teal bg-vital-teal/5 shadow-[0_0_0_1px_rgba(45,212,191,0.3)]"
                  : "border-clinical-600 bg-clinical-800 hover:border-slate-500"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-400">
                  <span>{iconFor(c.specialty)}</span> {c.specialty}
                </span>
                <span className="text-xs rounded-full px-2 py-0.5 bg-clinical-700 text-slate-300">{c.difficulty}</span>
              </div>
              <h3 className="font-medium text-lg mb-1">{c.title}</h3>
              <p className="text-sm text-slate-400">{c.chiefComplaint}</p>
              <p className="text-xs text-slate-500 mt-2">
                {c.patient.name}, {c.patient.age}
                {c.patient.sex === "male" ? "M" : "F"} — {c.setting}
              </p>
            </motion.button>
          ))}

        {!loading && cases.length === 0 && (
          <p className="text-sm text-slate-500 sm:col-span-2">
            No cases available yet — the server may still be starting, or check the server logs for a startup error.
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 mb-1">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-vital-teal/20 text-[11px] font-semibold text-vital-teal">
          2
        </span>
        <h2 className="text-xl font-semibold">Choose your attending</h2>
      </div>
      <p className="text-slate-400 mb-6 ml-7">Each one teaches a little differently.</p>

      <div className="grid sm:grid-cols-3 gap-3 mb-10">
        {PERSONA_OPTIONS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPersonaId(p.id)}
            className={`text-left px-4 py-3 rounded-xl border transition-colors ${
              personaId === p.id ? "border-vital-teal bg-vital-teal/10" : "border-clinical-600 bg-clinical-800 hover:border-slate-500"
            }`}
          >
            <div className={`text-sm font-medium mb-1 ${personaId === p.id ? "text-vital-teal" : "text-slate-200"}`}>
              {p.displayName}
            </div>
            <div className="text-xs text-slate-400">{p.description}</div>
          </button>
        ))}
      </div>

      <button
        disabled={!selectedCase}
        onClick={() => selectedCase && onBegin(selectedCase, personaId)}
        className="px-6 py-3 rounded-xl bg-vital-teal text-clinical-900 font-semibold disabled:opacity-40 hover:brightness-110 transition"
      >
        Begin Encounter →
      </button>
    </div>
  );
}
