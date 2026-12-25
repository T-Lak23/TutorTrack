import { Request, Response, NextFunction } from "express";
import { ZodTypeAny } from "zod";

// Checks req.body with a Zod schema. If it is wrong, errorHandler sends a 400.
export function validate(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body);
    next();
  };
}
