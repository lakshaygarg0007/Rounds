import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

/** Validates req.body against a zod schema, replacing it with the parsed/typed result on success. */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: "Invalid request body", details: result.error.flatten() });
      return;
    }
    req.body = result.data;
    next();
  };
}
