import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { listNotifications, markAllRead } from "./notifications.controller";

const router = Router();

router.use(requireAuth);

router.get("/", listNotifications);
router.patch("/read-all", markAllRead);

export default router;
