import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { createNoticeSchema } from "./notices.schema";
import { createNotice, deleteNotice, listNotices } from "./notices.controller";

const router = Router();

router.use(requireAuth);

router.get("/", listNotices);
router.post("/", requireRole("TEACHER"), validate(createNoticeSchema), createNotice);
router.delete("/:id", requireRole("TEACHER"), deleteNotice);

export default router;
