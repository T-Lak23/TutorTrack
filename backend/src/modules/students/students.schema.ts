import { z } from "zod";

export const createStudentSchema = z.object({
  name: z.string().trim().min(2, "Student name is too short"),
  email: z.string().email("Enter a valid student email"),
  parentName: z.string().trim().min(2, "Parent name is too short"),
  parentEmail: z.string().email("Enter a valid parent email"),
  batchIds: z.array(z.string()).default([]),
  photoKey: z.string().optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export const changeParentSchema = z.object({
  parentName: z.string().trim().min(2, "Parent name is too short"),
  parentEmail: z.string().email("Enter a valid parent email"),
});
