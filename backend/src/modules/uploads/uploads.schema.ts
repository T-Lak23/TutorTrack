import { z } from "zod";

export const presignSchema = z.object({
  fileName: z.string().min(1),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
  folder: z.enum(["homework", "students"]),
});
