import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { createHomeworkSchema } from "./homework.schema";
import { createHomework, deleteHomework, listHomework } from "./homework.controller";

const router = Router();

router.use(requireAuth);

router.get("/", listHomework);
router.post("/", requireRole("TEACHER"), validate(createHomeworkSchema), createHomework);
router.delete("/:id", requireRole("TEACHER"), deleteHomework);

export default router;
