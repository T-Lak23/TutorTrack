import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { parentChildren, teacherStats } from "./dashboard.controller";

const router = Router();

router.use(requireAuth);

router.get("/teacher", requireRole("TEACHER"), teacherStats);
router.get("/parent", requireRole("PARENT"), parentChildren);

export default router;
