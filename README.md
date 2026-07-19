# Rounds — an AI Attending

A voice-based Socratic clinical reasoning mentor for medical students, built around a multi-agent "Board":

- **Preceptor Agent** — a live voice attending that runs a progressive-reveal patient encounter and challenges your reasoning, not just your final answer.
- **Reasoning Auditor** — scores each checkpoint and flags cognitive biases (anchoring, premature closure, confirmation bias, availability bias).
- **Illness-Script Agent** — turns every completed case into a spaced-repetition flashcard.
- **Case Factory** (Content Studio) — Case Writer → Fact-Checker → Difficulty Calibrator → Fairness QA, a pipeline that can write and vet brand-new cases on demand.
- **Curriculum Planner** — recommends your next case based on your bias fingerprint and recent history.

This is an educational simulation only — not medical advice, and not a substitute for real clinical training or verified guidelines.

## Setup

1. **Install dependencies** (from the repo root):
   ```
   npm install
   ```

2. **Add your OpenAI API key.** Copy the example env file and edit it directly in your editor — never paste a real key into chat:
   ```
   copy server\.env.example server\.env
   ```
   Then open `server/.env` and set `OPENAI_API_KEY` to your own key. Your OpenAI project needs access to the Realtime API (`gpt-realtime-2.1`) and the GPT-5.6 model family.

3. **Run everything:**
   ```
   npm run dev
   ```
   This starts the API server on `http://localhost:4000` and the web app on `http://localhost:5173` (open this one in your browser). The web dev server proxies `/api` to the backend.

4. Allow microphone access when prompted — the live encounter is voice-based (you can also type instead, see below).

## What to try first

1. Open the app, pick a case (e.g. "Sudden Chest Pain After a Long Flight"), pick an attending persona, and click **Begin Encounter**.
2. Talk to the attending like a real patient encounter: ask history questions, ask for vitals, order labs/imaging. Prefer typing? There's a text box under the transcript that works identically.
3. When asked for your diagnosis and reasoning, answer out loud (or type) — you'll get a scored checkpoint with feedback, including whether you considered the must-not-miss diagnoses.
4. Finish the case to get a personalized illness-script flashcard.
5. Check the **Dashboard** tab for your bias fingerprint, recommended next case, and an **Export to Anki** button for your collected flashcards.
6. Try **Content Studio** to watch the Case Factory agents write and vet a brand-new case live.

If your connection drops mid-encounter, a **Reconnect** button appears next to the voice indicator instead of losing your progress.

## Project structure

```
server/   Node + TypeScript + Express backend, SQLite storage, all OpenAI agent calls
web/      React + Vite + TypeScript frontend
AGENTS.md Conventions for Codex (or any coding agent) working in this repo
```

See [AGENTS.md](./AGENTS.md) for architecture notes and conventions if you're extending this with an agent.

## Production-readiness notes

- For single-service hosting, run `npm run build` at the repo root and start with `NODE_ENV=production npm start`. The Express server serves both `/api/*` and the built React app from `web/dist`.
- Use Node 24 or newer in production. The backend uses Node's built-in `node:sqlite` module.
- Required environment variable: `OPENAI_API_KEY`. Most hosts inject `PORT` automatically; optional variables are listed in `server/.env.example`.
- Every POST route validates its body with zod and rejects malformed requests with a 400.
- Cost-sensitive routes (session start, checkpoint scoring, case generation) are rate-limited per IP to protect against runaway OpenAI spend.
- Express has a JSON 404 handler and a final error-handling middleware, so unexpected errors return a clean JSON response instead of crashing or leaking a stack trace.
- SQLite has indices on the foreign-key columns used for lookups.
- The Case Factory can run as a genuine background job (`CASE_FACTORY_AUTO_INTERVAL_MINUTES` in `.env`), not just on-demand - off by default since it spends real API credits.

## Known limitations / not yet built

- Multiplayer "Case Conference" mode and a longitudinal multi-day patient course are scaffolded for conceptually but not implemented.
- No authentication - the app assumes a single local student profile.
- Seed cases are hand-authored for demo purposes; treat AI-generated cases from Content Studio as needing human review before wider use (the pipeline flags this itself when fact-check or fairness QA fails).
