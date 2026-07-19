import { IllnessScriptCard, PublicCaseInfo, ReasoningAudit } from "./types";

const BASE = "/api";

export async function fetchCases(): Promise<PublicCaseInfo[]> {
  const res = await fetch(`${BASE}/cases`);
  const data = await res.json();
  return data.cases;
}

export async function startSession(caseId: string, personaId: string) {
  const res = await fetch(`${BASE}/sessions/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ caseId, personaId }),
  });
  if (!res.ok) throw new Error(`Failed to start session: ${res.status}`);
  return (await res.json()) as {
    sessionId: string;
    clientSecret: string;
    publicCaseInfo: PublicCaseInfo;
    persona: { id: string; displayName: string };
  };
}

export async function submitCheckpoint(
  sessionId: string,
  args: { checkpointId: string; studentDiagnosis: string; studentReasoning: string }
): Promise<ReasoningAudit> {
  const res = await fetch(`${BASE}/sessions/${sessionId}/checkpoint`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`Failed to score checkpoint: ${res.status}`);
  return res.json();
}

export async function endCase(sessionId: string, summary: string) {
  const res = await fetch(`${BASE}/sessions/${sessionId}/end`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ summary }),
  });
  if (!res.ok) throw new Error(`Failed to end case: ${res.status}`);
  return (await res.json()) as { flashcard: IllnessScriptCard; summary: string; averageScore: number | null };
}

export async function fetchDashboard() {
  const res = await fetch(`${BASE}/dashboard`);
  if (!res.ok) throw new Error(`Failed to fetch dashboard: ${res.status}`);
  return res.json();
}

export async function generateCaseStream(
  params: { topic: string; specialty: string; difficulty: "core" | "advanced" },
  onEvent: (event: { stage: string; status: string; result?: unknown }) => void
) {
  const res = await fetch(`${BASE}/content-studio/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok || !res.body) throw new Error(`Failed to start case generation: ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const line = part.trim();
      if (line.startsWith("data:")) {
        const json = line.slice(5).trim();
        try {
          onEvent(JSON.parse(json));
        } catch {
          // ignore malformed chunk
        }
      }
    }
  }
}
