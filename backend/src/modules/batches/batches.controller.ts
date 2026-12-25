import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { keyToUrl } from "../../config/s3";

// ---------------------------------------------------------------
// Create a batch
// ---------------------------------------------------------------
export async function createBatch(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { name, subject, startTime, days } = req.body;

  const batch = await prisma.batch.create({
    data: { tuitionId, name, subject: subject || null, startTime, days },
  });

  res.status(201).json(batch);
}

// ---------------------------------------------------------------
// List batches. A teacher sees all of them, a student sees their own.
// ---------------------------------------------------------------
export async function listBatches(req: Request, res: Response) {
  const user = req.authUser!;

  if (user.role === "TEACHER") {
    const batches = await prisma.batch.findMany({
      where: { tuitionId: user.tuitionId! },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { students: true } } },
    });
    return res.json(batches.map((b) => ({ ...b, studentCount: b._count.students })));
  }

  if (user.role === "STUDENT") {
    const links = await prisma.batchStudent.findMany({
      where: { studentId: user.id },
      include: { batch: true },
    });
    return res.json(links.map((link) => link.batch));
  }

  throw new AppError(403, "You are not allowed to do this");
}

// ---------------------------------------------------------------
// One batch with its students
// ---------------------------------------------------------------
export async function getBatch(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const batchId = req.params.id as string;

  const batch = await prisma.batch.findFirst({
    where: { id: batchId, tuitionId },
    include: {
      students: { include: { student: true }, orderBy: { student: { name: "asc" } } },
    },
  });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  const students = await Promise.all(
    batch.students.map(async (link) => ({
      id: link.student.id,
      name: link.student.name,
      email: link.student.email,
      status: link.student.status,
      photoUrl: await keyToUrl(link.student.avatarKey),
    }))
  );

  res.json({
    id: batch.id,
    name: batch.name,
    subject: batch.subject,
    startTime: batch.startTime,
    days: batch.days,
    students,
  });
}

// ---------------------------------------------------------------
// Delete a batch
// ---------------------------------------------------------------
export async function deleteBatch(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const batchId = req.params.id as string;

  const result = await prisma.batch.deleteMany({ where: { id: batchId, tuitionId } });
  if (result.count === 0) {
    throw new AppError(404, "Batch not found");
  }

  res.json({ message: "Batch deleted" });
}

// ---------------------------------------------------------------
// Add students to a batch
// ---------------------------------------------------------------
export async function addStudentsToBatch(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const batchId = req.params.id as string;
  const studentIds: string[] = req.body.studentIds;

  const batch = await prisma.batch.findFirst({ where: { id: batchId, tuitionId } });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  // Only students of this same tuition are allowed
  const count = await prisma.user.count({ where: { id: { in: studentIds }, tuitionId, role: "STUDENT" } });
  if (count !== studentIds.length) {
    throw new AppError(400, "One of the students was not found");
  }

  await prisma.batchStudent.createMany({
    data: studentIds.map((studentId) => ({ batchId, studentId })),
    skipDuplicates: true,
  });

  res.json({ message: "Students added" });
}

// ---------------------------------------------------------------
// Remove one student from a batch
// ---------------------------------------------------------------
export async function removeStudentFromBatch(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const batchId = req.params.id as string;
  const studentId = req.params.studentId as string;

  const batch = await prisma.batch.findFirst({ where: { id: batchId, tuitionId } });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  await prisma.batchStudent.deleteMany({ where: { batchId, studentId } });
  res.json({ message: "Student removed from batch" });
}
