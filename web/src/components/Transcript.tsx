import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { TranscriptEntry } from "../types";

export function Transcript({ entries }: { entries: TranscriptEntry[] }) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5 flex flex-col h-full">
      <h3 className="text-sm uppercase tracking-wide text-slate-400 mb-3">Live Transcript</h3>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {entries.length === 0 && <p className="text-sm text-slate-500">Say hello to begin the encounter…</p>}
        {entries.map((e) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
              e.role === "assistant" ? "bg-clinical-700 text-slate-100" : "bg-vital-teal/15 text-vital-teal ml-auto"
            }`}
          >
            {e.text}
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}
