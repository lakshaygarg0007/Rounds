import { motion } from "framer-motion";
import { RealtimeStatus } from "../realtime/useRealtimeSession";

export function VoiceOrb({ status }: { status: RealtimeStatus }) {
  const label =
    status === "connecting"
      ? "Connecting…"
      : status === "connected"
      ? "Listening"
      : status === "error"
      ? "Connection error"
      : status === "closed"
      ? "Ended"
      : "Idle";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-16 w-16 flex items-center justify-center">
        {status === "connected" && (
          <>
            <span className="absolute inset-0 rounded-full bg-vital-teal/30 animate-pulseRing" />
            <span className="absolute inset-0 rounded-full bg-vital-teal/20 animate-pulseRing [animation-delay:0.4s]" />
          </>
        )}
        <motion.div
          animate={status === "connected" ? { scale: [1, 1.08, 1] } : status === "connecting" ? { rotate: 360 } : { scale: 1 }}
          transition={
            status === "connected"
              ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
              : status === "connecting"
              ? { duration: 1.2, repeat: Infinity, ease: "linear" }
              : {}
          }
          className={`h-11 w-11 rounded-full ${status === "error" ? "bg-vital-rose" : "bg-vital-teal"} shadow-[0_0_30px_rgba(45,212,191,0.5)]`}
        />
      </div>
      <span className="text-[11px] uppercase tracking-widest text-slate-400">{label}</span>
    </div>
  );
}
