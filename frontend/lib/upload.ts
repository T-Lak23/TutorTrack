import { api } from "./api";

// Uploads a file straight to S3 in 3 steps:
// 1) ask our backend for a one-time upload link
// 2) PUT the file to that link (our server never sees the file)
// 3) return the "key" so we can save it in the database
export async function uploadFile(file: File, folder: "homework" | "students") {
  const { data } = await api.post("/uploads/presign", {
    fileName: file.name,
    contentType: file.type,
    folder,
  });

  const response = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type }, // must match what we asked for in step 1
    body: file,
  });

  if (!response.ok) {
    throw new Error("Upload failed");
  }

  return data.key as string;
}
