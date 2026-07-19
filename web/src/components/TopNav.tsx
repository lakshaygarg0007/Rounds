export type View = "home" | "live" | "summary" | "dashboard" | "studio";

const ITEMS: { id: View; label: string }[] = [
  { id: "home", label: "Cases" },
  { id: "dashboard", label: "Dashboard" },
  { id: "studio", label: "Content Studio" },
];

export function TopNav({ view, onNavigate }: { view: View; onNavigate: (v: View) => void }) {
  return (
    <nav className="flex items-center justify-between border-b border-clinical-600 bg-clinical-800/80 backdrop-blur px-6 py-4 sticky top-0 z-10">
      <button onClick={() => onNavigate("home")} className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-vital-teal animate-pulse" />
        <span className="font-semibold tracking-wide text-lg">Rounds</span>
        <span className="text-xs text-slate-400 ml-2 hidden sm:inline">AI Attending</span>
        <span className="hidden md:inline-flex items-center rounded-full border border-vital-teal/30 bg-vital-teal/10 px-2 py-0.5 text-[10px] font-medium text-vital-teal ml-2">
          🏆 Education Track
        </span>
      </button>
      <div className="flex gap-1">
        {ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
              view === item.id ? "bg-vital-teal/20 text-vital-teal" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
