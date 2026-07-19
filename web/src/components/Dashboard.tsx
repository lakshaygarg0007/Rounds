import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { fetchDashboard } from "../api";
import { IllnessScriptCard } from "../types";

interface DashboardData {
  biasFingerprint: {
    anchoring: number;
    premature_closure: number;
    confirmation_bias: number;
    availability_bias: number;
  };
  biasFingerprintSummary: string;
  sessionsCompleted: number;
  recommendation: { recommendedCaseId: string; rationale: string } | null;
  flashcards: { caseId: string; diseaseName: string; createdAt: string; card: IllnessScriptCard }[];
}

function toAnkiTsv(flashcards: DashboardData["flashcards"]): string {
  return flashcards
    .map(({ card }) => {
      const front = card.diseaseName;
      const back = [
        `<b>Epidemiology:</b> ${card.epidemiology}`,
        `<b>Timeline:</b> ${card.timeline}`,
        `<b>Risk factors:</b> ${card.riskFactors.join(", ")}`,
        `<b>Key discriminators:</b> ${card.keyDiscriminators.join(", ")}`,
        `<b>Must-not-miss:</b> ${card.mustNotMissReminder}`,
        `<b>Mnemonic:</b> ${card.mnemonic}`,
      ].join("<br>");
      // Anki's basic text import expects tab-separated Front/Back, no literal tabs/newlines inside fields.
      const sanitize = (s: string) => s.replace(/\t/g, " ").replace(/\r?\n/g, " ");
      return `${sanitize(front)}\t${sanitize(back)}`;
    })
    .join("\n");
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    fetchDashboard()
      .then(setData)
      .catch((err) => {
        console.error(err);
        setLoadError(true);
      });
  }, []);

  if (loadError) {
    return <div className="max-w-5xl mx-auto px-6 py-10 text-vital-rose">Couldn&apos;t load the dashboard. Is the server running?</div>;
  }

  if (!data) return <div className="max-w-5xl mx-auto px-6 py-10 text-slate-500">Loading dashboard…</div>;

  const biasData = [
    { name: "Anchoring", count: data.biasFingerprint.anchoring },
    { name: "Premature closure", count: data.biasFingerprint.premature_closure },
    { name: "Confirmation", count: data.biasFingerprint.confirmation_bias },
    { name: "Availability", count: data.biasFingerprint.availability_bias },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-semibold mb-1">Your dashboard</h1>
      <p className="text-slate-400 mb-8">{data.biasFingerprintSummary}</p>

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5">
          <h3 className="text-sm uppercase tracking-wide text-slate-400 mb-4">Bias fingerprint</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={biasData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1b2a40" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#111b2c", border: "1px solid #1b2a40" }} />
              <Bar dataKey="count" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5">
          <h3 className="text-sm uppercase tracking-wide text-slate-400 mb-4">Stats</h3>
          <p className="text-3xl font-bold text-vital-teal">{data.sessionsCompleted}</p>
          <p className="text-sm text-slate-400 mb-4">cases completed</p>
          {data.recommendation && (
            <div className="rounded-lg bg-vital-teal/10 border border-vital-teal/30 p-3 text-sm">
              <div className="text-vital-teal text-xs uppercase mb-1">Recommended next case</div>
              <div>{data.recommendation.rationale}</div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm uppercase tracking-wide text-slate-400">Illness scripts collected</h3>
        <button
          disabled={data.flashcards.length === 0}
          onClick={() => downloadTextFile("rounds-illness-scripts.txt", toAnkiTsv(data.flashcards), "text/tab-separated-values")}
          className="text-xs px-3 py-1.5 rounded-full border border-vital-teal/30 text-vital-teal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-vital-teal/10 transition-colors"
        >
          ⬇ Export to Anki
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {data.flashcards.length === 0 && (
          <p className="text-slate-500 text-sm">Complete a case to start collecting flashcards.</p>
        )}
        {data.flashcards.map((f) => (
          <div key={f.createdAt} className="rounded-xl border border-clinical-600 bg-clinical-800 p-4">
            <div className="font-medium">{f.diseaseName}</div>
            <div className="text-xs text-slate-400 mt-1">{f.card.timeline}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

