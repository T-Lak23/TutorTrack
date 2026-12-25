import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { rateLimit } from "../../middleware/rateLimit";
import { presignSchema } from "./uploads.schema";
import { presignUpload } from "./uploads.controller";

const router = Router();

router.post("/presign", requireAuth, requireRole("TEACHER"), rateLimit("presign", 30, 60), validate(presignSchema), presignUpload);

export default router;
