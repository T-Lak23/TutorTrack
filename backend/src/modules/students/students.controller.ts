import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { normalizeEmail } from "../../utils/email";
import { keyToUrl } from "../../config/s3";
import { getLock } from "../../lib/redisTools";
import { revokeAllRefreshTokens } from "../auth/auth.service";
import { inviteParent, inviteStudent } from "./students.service";

// Every query below has "tuitionId". That is how Teacher A never sees Teacher B's students.

// ---------------------------------------------------------------
// Add a student (this is the "admission")
// ---------------------------------------------------------------
export async function createStudent(req: Request, res: Response) {
  const teacher = req.authUser!;
  const tuitionId = teacher.tuitionId!;
  const { name, parentName, batchIds, photoKey } = req.body;
  const studentEmail = normalizeEmail(req.body.email);
  const parentEmail = normalizeEmail(req.body.parentEmail);

  if (studentEmail === parentEmail) {
    throw new AppError(400, "Student and parent need two different email addresses");
  }
  if (photoKey && !photoKey.startsWith(`${tuitionId}/`)) {
    throw new AppError(400, "Invalid photo");
  }

  const emailTaken = await prisma.user.findUnique({ where: { email: studentEmail } });
  if (emailTaken) {
    throw new AppError(409, "This student email is already registered");
  }

  const existingParent = await prisma.user.findUnique({ where: { email: parentEmail } });
  if (existingParent && existingParent.role !== "PARENT") {
    throw new AppError(409, "This parent email already belongs to a teacher or student account");
  }

  // Batches must belong to this teacher
  const batchCount = await prisma.batch.count({ where: { id: { in: batchIds }, tuitionId } });
  if (batchCount !== batchIds.length) {
    throw new AppError(400, "One of the batches was not found");
  }

  const result = await prisma.$transaction(async (tx) => {
    const student = await tx.user.create({
      data: { name, email: studentEmail, role: "STUDENT", status: "INVITED", tuitionId, avatarKey: photoKey ?? null },
    });

    const parent =
      existingParent ??
      (await tx.user.create({
        data: { name: parentName, email: parentEmail, role: "PARENT", status: "INVITED" },
      }));

    await tx.parentStudent.create({ data: { tuitionId, studentId: student.id, parentId: parent.id } });

    if (batchIds.length > 0) {
      await tx.batchStudent.createMany({
        data: batchIds.map((batchId: string) => ({ batchId, studentId: student.id })),
      });
    }

    return { student, parent };
  });

  await inviteStudent(result.student, teacher.tuitionName!);
  await inviteParent(result.parent, result.student.name, teacher.tuitionName!);

  res.status(201).json({ message: "Student added. Invite emails are on the way." });
}

// ---------------------------------------------------------------
// List students
// ---------------------------------------------------------------
export async function listStudents(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;

  const students = await prisma.user.findMany({
    where: { tuitionId, role: "STUDENT" },
    orderBy: { name: "asc" },
    include: {
      batchLinks: { include: { batch: true } },
      asStudent: { include: { parent: true } },
    },
  });

  const result = await Promise.all(
    students.map(async (student) => {
      const parent = student.asStudent[0]?.parent;
      return {
        id: student.id,
        name: student.name,
        email: student.email,
        status: student.status,
        photoUrl: await keyToUrl(student.avatarKey),
        batches: student.batchLinks.map((link) => ({ id: link.batch.id, name: link.batch.name })),
        parent: parent ? { id: parent.id, name: parent.name, email: parent.email, status: parent.status } : null,
      };
    })
  );

  res.json(result);
}

// ---------------------------------------------------------------
// Pause or resume a student
// ---------------------------------------------------------------
export async function updateStudentStatus(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const studentId = req.params.id as string;

  const student = await prisma.user.findFirst({ where: { id: studentId, tuitionId, role: "STUDENT" } });
  if (!student) {
    throw new AppError(404, "Student not found");
  }

  if (req.body.status === "INACTIVE") {
    await prisma.user.update({ where: { id: student.id }, data: { status: "INACTIVE" } });
    // Log the student out on every device, right now.
    await revokeAllRefreshTokens(student.id);
  } else {
    // Back to ACTIVE, but if they never set a password they are still just INVITED.
    await prisma.user.update({
      where: { id: student.id },
      data: { status: student.passwordHash ? "ACTIVE" : "INVITED" },
    });
  }

  res.json({ message: "Student updated" });
}

// ---------------------------------------------------------------
// Send the invite again
// ---------------------------------------------------------------
export async function resendInvite(req: Request, res: Response) {
  const teacher = req.authUser!;
  const studentId = req.params.id as string;

  const student = await prisma.user.findFirst({
    where: { id: studentId, tuitionId: teacher.tuitionId, role: "STUDENT" },
  });
  if (!student) {
    throw new AppError(404, "Student not found");
  }
  if (student.status !== "INVITED") {
    throw new AppError(400, "This student has already joined");
  }

  // Lock: one resend per student per minute, even if the button is clicked many times
  const gotLock = await getLock(`lock:resend-invite:${student.id}`, 60);
  if (!gotLock) {
    throw new AppError(429, "Invite was just sent. Please wait a minute.");
  }

  await inviteStudent(student, teacher.tuitionName!);
  res.json({ message: "Invite sent again" });
}

// ---------------------------------------------------------------
// Change the parent's email (only the teacher can do this)
// ---------------------------------------------------------------
export async function changeParent(req: Request, res: Response) {
  const teacher = req.authUser!;
  const studentId = req.params.id as string;
  const parentEmail = normalizeEmail(req.body.parentEmail);

  const student = await prisma.user.findFirst({
    where: { id: studentId, tuitionId: teacher.tuitionId, role: "STUDENT" },
    include: { asStudent: true },
  });
  if (!student) {
    throw new AppError(404, "Student not found");
  }
  if (student.email === parentEmail) {
    throw new AppError(400, "Student and parent need two different email addresses");
  }

  const existingParent = await prisma.user.findUnique({ where: { email: parentEmail } });
  if (existingParent && existingParent.role !== "PARENT") {
    throw new AppError(409, "This email already belongs to a teacher or student account");
  }

  const oldParentIds = student.asStudent.map((link) => link.parentId);

  const newParent = await prisma.$transaction(async (tx) => {
    await tx.parentStudent.deleteMany({ where: { studentId: student.id } });

    const parent =
      existingParent ??
      (await tx.user.create({
        data: { name: req.body.parentName, email: parentEmail, role: "PARENT", status: "INVITED" },
      }));

    await tx.parentStudent.create({
      data: { tuitionId: teacher.tuitionId!, studentId: student.id, parentId: parent.id },
    });
    return parent;
  });

  // An old parent with no children left is switched off and logged out.
  for (const oldParentId of oldParentIds) {
    if (oldParentId === newParent.id) continue;
    const childrenLeft = await prisma.parentStudent.count({ where: { parentId: oldParentId } });
    if (childrenLeft === 0) {
      await prisma.user.update({ where: { id: oldParentId }, data: { status: "INACTIVE" } });
      await revokeAllRefreshTokens(oldParentId);
    }
  }

  await inviteParent(newParent, student.name, teacher.tuitionName!);
  res.json({ message: "Parent updated" });
}
