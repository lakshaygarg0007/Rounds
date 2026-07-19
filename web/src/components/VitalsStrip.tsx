import { AnimatePresence, motion } from "framer-motion";
import { Vital } from "../types";

export function VitalsStrip({ vitals }: { vitals: Vital[] }) {
  return (
    <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5">
      <h3 className="text-sm uppercase tracking-wide text-slate-400 mb-3">Vitals</h3>
      {vitals.length === 0 ? (
        <p className="text-sm text-slate-500">Not yet checked — ask for vitals to reveal them.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <AnimatePresence>
            {vitals.map((v) => (
              <motion.div
                key={v.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`rounded-xl p-3 border ${
                  v.abnormal ? "border-vital-rose/40 bg-vital-rose/10" : "border-clinical-600 bg-clinical-700/50"
                }`}
              >
                <div className="text-[11px] text-slate-400">{v.label}</div>
                <div className={`font-semibold ${v.abnormal ? "text-vital-rose" : "text-slate-100"}`}>{v.value}</div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
