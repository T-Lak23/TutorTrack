import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { saveAttendanceSchema } from "./attendance.schema";
import { getBatchAttendance, getStudentAttendance, saveAttendance } from "./attendance.controller";

const router = Router();

router.use(requireAuth);

router.post("/", requireRole("TEACHER"), validate(saveAttendanceSchema), saveAttendance);
router.get("/batch/:batchId", requireRole("TEACHER"), getBatchAttendance);
router.get("/student/:studentId", getStudentAttendance); // access is checked inside

export default router;
