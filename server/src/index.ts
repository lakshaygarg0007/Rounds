import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config";
import { sessionsRouter } from "./routes/sessions";
import { casesRouter } from "./routes/cases";
import { checkpointsRouter } from "./routes/checkpoints";
import { endCaseRouter } from "./routes/endCase";
import { dashboardRouter } from "./routes/dashboard";
import { contentStudioRouter } from "./routes/contentStudio";
import { startCaseFactoryScheduler } from "./jobs/caseFactoryScheduler";
import "./db/db";

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*" }));
app.use(express.json({ limit: "2mb" }));

app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/sessions", sessionsRouter);
app.use("/api/sessions", checkpointsRouter);
app.use("/api/sessions", endCaseRouter);
app.use("/api/cases", casesRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/content-studio", contentStudioRouter);

const webDistPath = path.resolve(__dirname, "../../web/dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(webDistPath, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  if (res.headersSent) return;
  res.status(500).json({ error: "Internal server error" });
});

app.listen(config.port, () => {
  console.log(`Rounds server listening on http://localhost:${config.port}`);
  startCaseFactoryScheduler();
});
