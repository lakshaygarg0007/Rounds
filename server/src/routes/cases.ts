import { Router } from "express";
import { getAllCases } from "../data/loadCases";
import { toPublicCaseInfo } from "../types/case";

export const casesRouter = Router();

casesRouter.get("/", (_req, res) => {
  const cases = getAllCases().map(toPublicCaseInfo);
  res.json({ cases });
});
