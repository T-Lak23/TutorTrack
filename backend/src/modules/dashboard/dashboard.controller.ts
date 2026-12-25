import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { keyToUrl } from "../../config/s3";
import { toDateOnly } from "../../utils/dates";

const dateQuery = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

// Numbers for the teacher's home page
export async function teacherStats(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { date } = dateQuery.parse(req.query);

  const [students, batches, pendingInvites, absentToday] = await Promise.all([
    prisma.user.count({ where: { tuitionId, role: "STUDENT", status: { not: "INACTIVE" } } }),
    prisma.batch.count({ where: { tuitionId } }),
    prisma.user.count({ where: { tuitionId, role: "STUDENT", status: "INVITED" } }),
    prisma.attendance.count({ where: { tuitionId, date: toDateOnly(date), status: "ABSENT" } }),
  ]);

  res.json({ students, batches, pendingInvites, absentToday });
}

// The parent's home page: each child with today's attendance
export async function parentChildren(req: Request, res: Response) {
  const parentId = req.authUser!.id;
  const { date } = dateQuery.parse(req.query);

  const links = await prisma.parentStudent.findMany({
    where: { parentId, student: { status: { not: "INACTIVE" } } },
    include: {
      tuition: true,
      student: {
        include: {
          batchLinks: { include: { batch: true } },
          attendance: { where: { date: toDateOnly(date) }, include: { batch: true } },
        },
      },
    },
  });

  const children = await Promise.all(
    links.map(async (link) => ({
      id: link.student.id,
      name: link.student.name,
      tuitionName: link.tuition.name,
      photoUrl: await keyToUrl(link.student.avatarKey),
      batches: link.student.batchLinks.map((b) => ({ id: b.batch.id, name: b.batch.name, startTime: b.batch.startTime, days: b.batch.days })),
      today: link.student.attendance.map((a) => ({ batchName: a.batch.name, status: a.status })),
    }))
  );

  res.json(children);
}
