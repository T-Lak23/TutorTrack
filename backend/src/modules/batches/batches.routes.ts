import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { addStudentsSchema, createBatchSchema } from "./batches.schema";
import {
  addStudentsToBatch,
  createBatch,
  deleteBatch,
  getBatch,
  listBatches,
  removeStudentFromBatch,
} from "./batches.controller";

const router = Router();

router.use(requireAuth);

router.get("/", requireRole("TEACHER", "STUDENT"), listBatches);

router.post("/", requireRole("TEACHER"), validate(createBatchSchema), createBatch);
router.get("/:id", requireRole("TEACHER"), getBatch);
router.delete("/:id", requireRole("TEACHER"), deleteBatch);
router.post("/:id/students", requireRole("TEACHER"), validate(addStudentsSchema), addStudentsToBatch);
router.delete("/:id/students/:studentId", requireRole("TEACHER"), removeStudentFromBatch);

export default router;
