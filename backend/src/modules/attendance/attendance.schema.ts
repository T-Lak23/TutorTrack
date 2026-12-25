import { z } from "zod";

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must look like 2026-12-21");

export const saveAttendanceSchema = z.object({
  batchId: z.string(),
  date: dateText,
  records: z
    .array(
      z.object({
        studentId: z.string(),
        status: z.enum(["PRESENT", "ABSENT", "LATE"]),
      })
    )
    .min(1, "Mark at least one student"),
});

export const batchDateQuery = z.object({ date: dateText });
export const monthQuery = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/, "Month must look like 2026-12") });
