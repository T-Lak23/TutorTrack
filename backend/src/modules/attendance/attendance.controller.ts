import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { prettyDate, toDateOnly } from "../../utils/dates";
import { getLock, releaseLock } from "../../lib/redisTools";
import { queueEmail } from "../../queues/email.queue";
import { notifyUser } from "../../services/notification.service";
import { canViewStudent } from "../../services/access.service";
import { batchDateQuery, monthQuery } from "./attendance.schema";

// ---------------------------------------------------------------
// Teacher saves attendance for a whole batch (one day)
// ---------------------------------------------------------------
export async function saveAttendance(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { batchId, date, records } = req.body;

  const batch = await prisma.batch.findFirst({ where: { id: batchId, tuitionId } });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  // Lock: stops a double click (or two open tabs) from saving the same class twice at once.
  const lockKey = `lock:attendance:${batchId}:${date}`;
  const gotLock = await getLock(lockKey, 10);
  if (!gotLock) {
    throw new AppError(429, "Attendance is already being saved. Please wait a moment.");
  }

  try {
    const day = toDateOnly(date);

    const members = await prisma.batchStudent.findMany({
      where: { batchId },
      include: { student: { include: { asStudent: { include: { parent: true } } } } },
    });
    const oldRecords = await prisma.attendance.findMany({ where: { batchId, date: day } });

    for (const record of records) {
      const member = members.find((m) => m.studentId === record.studentId);
      if (!member) continue; // this student is not in this batch, ignore

      const before = oldRecords.find((old) => old.studentId === record.studentId);

      await prisma.attendance.upsert({
        where: { batchId_studentId_date: { batchId, studentId: record.studentId, date: day } },
        update: { status: record.status },
        create: { tuitionId, batchId, studentId: record.studentId, date: day, status: record.status },
      });

      // Saving the same status again should not spam the parent
      if (before?.status === record.status) continue;

      const student = member.student;
      const dateText = prettyDate(day);
      const statusText = record.status.toLowerCase();

      for (const link of student.asStudent) {
        const parent = link.parent;
        if (parent.status === "INACTIVE") continue;

        await notifyUser(parent.id, "ATTENDANCE", `${student.name} was marked ${statusText}`, `${batch.name} on ${dateText}`);

        // The email goes out only for absent or late, so parents are not flooded
        if (record.status !== "PRESENT") {
          await queueEmail({
            type: "ATTENDANCE_ALERT",
            to: parent.email,
            name: parent.name,
            childName: student.name,
            batchName: batch.name,
            date: dateText,
            status: record.status,
          });
        }
      }
    }
  } finally {
    await releaseLock(lockKey); // always free the lock, even if something failed
  }

  res.json({ message: "Attendance saved" });
}

// ---------------------------------------------------------------
// Teacher opens one class: all students + what was marked
// ---------------------------------------------------------------
export async function getBatchAttendance(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const batchId = req.params.batchId as string;
  const { date } = batchDateQuery.parse(req.query);

  const batch = await prisma.batch.findFirst({ where: { id: batchId, tuitionId } });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  const members = await prisma.batchStudent.findMany({
    where: { batchId, student: { status: { not: "INACTIVE" } } },
    include: { student: true },
    orderBy: { student: { name: "asc" } },
  });
  const records = await prisma.attendance.findMany({ where: { batchId, date: toDateOnly(date) } });

  res.json({
    students: members.map((m) => ({
      id: m.student.id,
      name: m.student.name,
      status: records.find((r) => r.studentId === m.studentId)?.status ?? null,
    })),
  });
}

// ---------------------------------------------------------------
// One student's attendance for one month (teacher, the student, or the parent)
// ---------------------------------------------------------------
export async function getStudentAttendance(req: Request, res: Response) {
  const user = req.authUser!;
  const studentId = req.params.studentId as string;
  const { month } = monthQuery.parse(req.query);

  const allowed = await canViewStudent(user, studentId);
  if (!allowed) {
    throw new AppError(404, "Student not found");
  }

  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const end = new Date(Date.UTC(year, monthNumber, 1));

  const records = await prisma.attendance.findMany({
    where: { studentId, date: { gte: start, lt: end } },
    include: { batch: true },
    orderBy: { date: "asc" },
  });

  const present = records.filter((r) => r.status === "PRESENT").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;
  const late = records.filter((r) => r.status === "LATE").length;
  const total = records.length;

  res.json({
    summary: {
      present,
      absent,
      late,
      total,
      // Late still counts as attended
      percentage: total === 0 ? 0 : Math.round(((present + late) / total) * 100),
    },
    records: records.map((r) => ({
      id: r.id,
      date: r.date.toISOString().slice(0, 10),
      status: r.status,
      batchName: r.batch.name,
    })),
  });
}
