import { z } from "zod";

export const createBatchSchema = z.object({
  name: z.string().trim().min(2, "Batch name is too short"),
  subject: z.string().trim().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must look like 17:00"),
  days: z.array(z.enum(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"])).min(1, "Pick at least one day"),
});

export const addStudentsSchema = z.object({
  studentIds: z.array(z.string()).min(1, "Pick at least one student"),
});
