import { z } from "zod";

export const createNoticeSchema = z
  .object({
    type: z.enum(["HOLIDAY", "CLASS_CANCELLED", "GENERAL"]),
    title: z.string().trim().min(2, "Title is too short"),
    message: z.string().trim().min(2, "Message is too short"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),

    // WHO: everyone, some batches, or some students
    audience: z.enum(["EVERYONE", "BATCHES", "STUDENTS"]).default("EVERYONE"),
    // WHICH GROUP: students and parents, only parents, or only students
    sendTo: z.enum(["BOTH", "PARENTS", "STUDENTS"]).default("BOTH"),

    batchIds: z.array(z.string()).default([]),
    studentIds: z.array(z.string()).default([]),
  })
  .refine((data) => data.audience !== "BATCHES" || data.batchIds.length > 0, {
    message: "Pick at least one batch",
    path: ["batchIds"],
  })
  .refine((data) => data.audience !== "STUDENTS" || data.studentIds.length > 0, {
    message: "Pick at least one student",
    path: ["studentIds"],
  });
