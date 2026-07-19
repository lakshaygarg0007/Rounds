# AGENTS.md — Rounds

Conventions for any Codex agent (CLI, IDE extension, or cloud) working in this repo.

## Project shape
- `server/` — Node + TypeScript + Express backend. CommonJS modules (no `.js` extensions needed in relative imports). Entry: `src/index.ts`.
- `web/` — React + Vite + TypeScript frontend. ESM. Entry: `src/main.tsx`.
- Root `package.json` uses npm workspaces (`server`, `web`). Run `npm install` once at the repo root, not inside each package.

## Running
- `npm run dev` at the repo root runs both the server (port 4000) and web app (port 5173) concurrently.
- Server requires `server/.env` (copy from `server/.env.example`) with a real `OPENAI_API_KEY`. Never commit `.env` or paste a key into chat/commits/logs.

## Core domain model
- `ClinicalCase` (`server/src/types/case.ts`) is the single source of truth for a case: vitals, history, exam, labs, imaging, differential, ground-truth diagnosis, must-not-miss list, checkpoints, an optional twist.
- The ground-truth answer key (diagnosis, ideal reasoning, must-not-miss) must NEVER be sent to the browser. Only `PublicCaseInfo` (patient banner-level info) is exposed before/at session start; everything else reaches the client only via realtime tool-call events as the encounter unfolds.

## Multi-agent architecture ("The Board")
- Live: Preceptor Agent (realtime voice, `server/src/routes/sessions.ts` + `server/src/realtime/`) → Reasoning Auditor (`agents/reasoningAuditor.ts`) → Illness-Script Agent (`agents/illnessScriptAgent.ts`).
- Background/on-demand "Case Factory" (`routes/contentStudio.ts`): Case Writer → Fact-Checker → Difficulty Calibrator → Fairness QA, streamed to the UI as Server-Sent Events.
- All structured text-agent calls go through `agents/structuredCall.ts` (Responses API, `text.format: json_schema`, strict mode). Keep new agents consistent with this helper rather than hand-rolling new call patterns.
- Model tiers (`server/src/config.ts`): `gpt-5.6-sol` (highest-stakes reasoning: auditor, case writer, fact-checker, fairness QA), `gpt-5.6-terra` (moderate: difficulty calibrator, curriculum planner), `gpt-5.6-luna` (cheap/fast: illness-script writer, analytics rollups). Prefer this tiering for any new agent rather than defaulting everything to Sol.

## Realtime voice integration
- Uses the OpenAI Realtime API (GA) over WebRTC with a server-minted ephemeral client secret (`POST /v1/realtime/client_secrets`), not the unified `/v1/realtime/calls` passthrough - this keeps per-case instructions/tools off the client's request path and off the client entirely.
- Event names (`web/src/realtime/useRealtimeSession.ts`) follow the GA interface (e.g. `response.output_audio_transcript.done`, `response.function_call_arguments.done`). If tool calls or transcripts stop firing after an API change, log raw `dc.onmessage` payloads first and diff against the current Realtime API reference before changing handler logic.
- Tool/function definitions live in `server/src/realtime/tools.ts`; the model fills in tool call arguments itself from case data already in its instructions - tools exist to update the UI and log to our backend, not to fetch secret data.
- Realtime session `tools` do NOT accept a `strict` field (unlike the Responses API's function-calling/structured-outputs schemas) - the live API rejects it with `unknown_parameter`. Keep `additionalProperties: false` + `required` for schema discipline, but never add `strict` inside `server/src/realtime/tools.ts`.
- The frontend also supports typed input (`sendText` in `useRealtimeSession.ts`, wired into `CaseView.tsx`) as an accessibility/demo-safety fallback - it goes through the same `conversation.item.create` + `response.create` events as voice, so tool-calling behaves identically either way.

## API hardening conventions
- Every POST route validates `req.body` with a zod schema via `middleware/validate.ts` (`validateBody(schema)`) - add a schema for any new route rather than casting `req.body as T`.
- Cost-sensitive routes (anything that calls an OpenAI agent) are wrapped with `middleware/rateLimit.ts` (simple in-memory fixed-window limiter, per IP). Apply it to new routes that call agents, tuned to how expensive/abusable the route is.
- `server/src/index.ts` has global request logging, a JSON 404 handler, and a final JSON error-handling middleware (must keep the 4-arg `(err, req, res, next)` signature for Express to treat it as an error handler).

## Background automation
- `server/src/jobs/caseFactoryScheduler.ts` can run the Case Factory pipeline on a real interval (not just on-demand from Content Studio), realizing the "always-on background work" pattern concretely. Disabled by default - opt in via `CASE_FACTORY_AUTO_INTERVAL_MINUTES` in `.env` since every run spends real API credits.

## Adding a new case
- Prefer generating via the Content Studio pipeline (`POST /api/content-studio/generate`) over hand-writing JSON, so it goes through fact-check and fairness QA automatically. Hand-authored seed cases live in `server/src/data/cases/*.json` and follow the same `ClinicalCase` shape (minus `id`, which is assigned on load/generation).

## Known extension points (not yet built)
- Multiplayer "Case Conference" mode (multiple students per session) and a longitudinal multi-day patient course are intentionally out of scope for the current build. The data model and routes are structured so they can be added without a rewrite, but there is no multi-student session sync yet.

## Testing / validation
- No automated test suite yet. At minimum, run `npm run typecheck` at the root before considering a change done, and manually smoke-test `POST /api/sessions/start` with a valid API key before relying on the voice flow.
