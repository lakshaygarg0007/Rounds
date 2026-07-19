import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy server/.env.example to server/.env and fill in your own values (never share API keys in chat).`
    );
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  openaiApiKey: required("OPENAI_API_KEY"),
  models: {
    sol: process.env.MODEL_SOL ?? "gpt-5.6-sol",
    terra: process.env.MODEL_TERRA ?? "gpt-5.6-terra",
    luna: process.env.MODEL_LUNA ?? "gpt-5.6-luna",
  },
  realtimeModel: process.env.REALTIME_MODEL ?? "gpt-realtime-2.1",
  realtimeReasoningEffort: process.env.REALTIME_REASONING_EFFORT ?? "medium",
  dbPath: process.env.DB_PATH ?? "./data/rounds.db",
};
