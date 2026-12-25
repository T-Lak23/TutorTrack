import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

// The last stop. Any error thrown in the app ends up here.
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first.path.join(".");
    return res.status(400).json({ message: field ? `${field}: ${first.message}` : first.message });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message, code: err.code });
  }

  console.error(err);
  return res.status(500).json({ message: "Something went wrong on our side" });
}
