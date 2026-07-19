import { AnimatePresence, motion } from "framer-motion";
import { ImagingResult, LabResult } from "../types";

export function FindingsPanel({ labs, imaging }: { labs: LabResult[]; imaging: ImagingResult[] }) {
  return (
    <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5">
      <h3 className="text-sm uppercase tracking-wide text-slate-400 mb-3">Labs & Imaging</h3>
      {labs.length === 0 && imaging.length === 0 ? (
        <p className="text-sm text-slate-500">Nothing ordered yet.</p>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {labs.map((lab) => (
              <motion.div
                key={lab.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center justify-between rounded-lg px-3 py-2 border ${
                  lab.abnormal ? "border-vital-amber/40 bg-vital-amber/10" : "border-clinical-600 bg-clinical-700/40"
                }`}
              >
                <div>
                  <div className="text-sm font-medium">{lab.name}</div>
                  <div className="text-xs text-slate-400">Normal: {lab.normalRange}</div>
                </div>
                <div className={`font-semibold text-sm ${lab.abnormal ? "text-vital-amber" : "text-slate-200"}`}>{lab.value}</div>
              </motion.div>
            ))}
            {imaging.map((img) => (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded-lg px-3 py-2 border border-vital-teal/30 bg-vital-teal/5"
              >
                <div className="text-sm font-medium">{img.name}</div>
                <div className="text-xs text-slate-300 mt-1">{img.findingSummary}</div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
