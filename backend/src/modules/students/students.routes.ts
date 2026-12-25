import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { rateLimit } from "../../middleware/rateLimit";
import { changeParentSchema, createStudentSchema, updateStatusSchema } from "./students.schema";
import { changeParent, createStudent, listStudents, resendInvite, updateStudentStatus } from "./students.controller";

const router = Router();

// Only teachers can use every route in this file
router.use(requireAuth, requireRole("TEACHER"));

router.get("/", listStudents);
router.post("/", rateLimit("add-student", 30, 600), validate(createStudentSchema), createStudent);
router.patch("/:id/status", validate(updateStatusSchema), updateStudentStatus);
router.post("/:id/resend-invite", rateLimit("resend-invite", 10, 600), resendInvite);
router.patch("/:id/parent", validate(changeParentSchema), changeParent);

export default router;
