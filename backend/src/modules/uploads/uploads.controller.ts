import crypto from "crypto";
import { Request, Response } from "express";
import { createUploadUrl } from "../../config/s3";

// Step 1 of an upload. The browser asks: "may I upload this file?"
// We answer with a one-time link. The file itself never passes through our server.
export async function presignUpload(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { fileName, contentType, folder } = req.body;

  // Keep the file name safe: only letters, numbers, dot, dash, underscore
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");

  // The key starts with the tuition id, so every file is tied to one tenant
  const key = `${tuitionId}/${folder}/${crypto.randomUUID()}-${safeName}`;

  const uploadUrl = await createUploadUrl(key, contentType);

  res.json({ uploadUrl, key });
}
