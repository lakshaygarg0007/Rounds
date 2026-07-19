import { PublicCaseInfo } from "../types";

export function PatientBanner({ caseInfo }: { caseInfo: PublicCaseInfo }) {
  return (
    <div className="rounded-2xl border border-clinical-600 bg-clinical-800 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{caseInfo.patient.name}</h2>
          <p className="text-sm text-slate-400">
            {caseInfo.patient.age}
            {caseInfo.patient.sex === "male" ? "M" : "F"} · {caseInfo.setting}
          </p>
        </div>
        <span className="text-xs rounded-full px-3 py-1 bg-clinical-700 text-slate-300">{caseInfo.specialty}</span>
      </div>
      <p className="mt-3 text-slate-200">&ldquo;{caseInfo.chiefComplaint}&rdquo;</p>
    </div>
  );
}
