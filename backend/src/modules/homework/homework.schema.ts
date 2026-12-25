import { z } from "zod";

export const createHomeworkSchema = z.object({
  batchId: z.string(),
  title: z.string().trim().min(2, "Title is too short"),
  description: z.string().trim().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must look like 2026-12-21"),
  fileKey: z.string().optional(),
});
