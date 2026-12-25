import { Request, Response } from "express";
import { Notice } from "../../generated/prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { toDateOnly } from "../../utils/dates";
import { deleteCache, getCache, getLock, setCache } from "../../lib/redisTools";
import { queueManyEmails } from "../../queues/email.queue";
import {
  getNoticeRecipients,
  NoticeAudience,
  NoticeSendTo,
} from "../../services/recipients.service";
import { notifyUser } from "../../services/notification.service";

// Only the "for everyone" notices are cached. They are the ones every student
// and parent asks for all day. Targeted notices are few, so we read them straight from Postgres.
function everyoneCacheKey(tuitionId: string) {
  return `notices:everyone:${tuitionId}`;
}

async function getEveryoneNotices(tuitionId: string) {
  const cached = await getCache<Notice[]>(everyoneCacheKey(tuitionId));
  if (cached) return cached;

  const notices = await prisma.notice.findMany({
    where: { tuitionId, forEveryone: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  await setCache(everyoneCacheKey(tuitionId), notices, 300);
  return notices;
}

// A readable sentence for the teacher's list, like "Parents of Class 10 Maths"
async function makeAudienceLabel(
  tuitionId: string,
  audience: NoticeAudience,
  sendTo: NoticeSendTo,
  batchIds: string[],
  studentCount: number,
) {
  if (audience === "EVERYONE") {
    if (sendTo === "PARENTS") return "All parents";
    if (sendTo === "STUDENTS") return "All students";
    return "Everyone";
  }

  if (audience === "BATCHES") {
    const batches = await prisma.batch.findMany({
      where: { id: { in: batchIds }, tuitionId },
    });
    const names = batches.map((batch) => batch.name).join(", ");
    if (sendTo === "PARENTS") return `Parents of ${names}`;
    if (sendTo === "STUDENTS") return `Students of ${names}`;
    return `Students and parents of ${names}`;
  }

  const students = `${studentCount} selected student${studentCount === 1 ? "" : "s"}`;
  if (sendTo === "PARENTS") return `Parents of ${students}`;
  if (sendTo === "STUDENTS")
    return students[0].toUpperCase() + students.slice(1);
  return `${students} and their parents`;
}

// ---------------------------------------------------------------
// Teacher posts a notice
// ---------------------------------------------------------------
export async function createNotice(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { type, title, message, date, audience, sendTo, batchIds, studentIds } =
    req.body;

  // 1) Batches must belong to this teacher
  if (audience === "BATCHES") {
    const batchCount = await prisma.batch.count({
      where: { id: { in: batchIds }, tuitionId },
    });
    if (batchCount !== batchIds.length) {
      throw new AppError(400, "One of the batches was not found");
    }
  }

  // 2) Work out who will receive it
  const { students, people } = await getNoticeRecipients({
    tuitionId,
    audience,
    sendTo,
    batchIds,
    studentIds,
  });

  if (audience === "STUDENTS" && students.length !== studentIds.length) {
    throw new AppError(400, "One of the students was not found or is paused");
  }
  if (people.length === 0) {
    throw new AppError(400, "There is nobody to send this notice to yet");
  }

  // 3) Lock: a double click on "Send" must not email everyone twice
  const lockKey = `lock:notice:${tuitionId}:${audience}:${sendTo}:${type}:${title.toLowerCase().slice(0, 80)}`;
  const gotLock = await getLock(lockKey, 30);
  if (!gotLock) {
    throw new AppError(
      429,
      "This notice was just sent. Please wait 30 seconds before sending it again.",
    );
  }

  // 4) Save it. A notice for everyone needs no list of people.
  //    A targeted notice remembers exactly who can see it.
  const forEveryone = audience === "EVERYONE" && sendTo === "BOTH";
  const audienceLabel = await makeAudienceLabel(
    tuitionId,
    audience,
    sendTo,
    batchIds,
    students.length,
  );

  const notice = await prisma.notice.create({
    data: {
      tuitionId,
      type,
      title,
      message,
      date: date ? toDateOnly(date) : null,
      forEveryone,
      audienceLabel,
      recipients: forEveryone
        ? undefined
        : {
            createMany: {
              data: people.map((person) => ({ userId: person.id })),
            },
          },
    },
  });

  // The "for everyone" list may have changed, so throw the old copy away
  await deleteCache(everyoneCacheKey(tuitionId));

  // 5) Tell only the chosen people: bell + live toast now, email through the queue
  for (const person of people) {
    await notifyUser(person.id, "NOTICE", title, message);
  }
  await queueManyEmails(
    people.map((person) => ({
      type: "NOTICE_POSTED" as const,
      to: person.email,
      name: person.name,
      role: person.role,
      childNames: person.childNames,
      noticeType: type,
      title,
      message,
    })),
  );

  res.status(201).json(notice);
}

// ---------------------------------------------------------------
// List notices. Each person sees only what was meant for them.
// ---------------------------------------------------------------
export async function listNotices(req: Request, res: Response) {
  const user = req.authUser!;

  // The teacher sees everything they ever sent
  if (user.role === "TEACHER") {
    const notices = await prisma.notice.findMany({
      where: { tuitionId: user.tuitionId! },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return res.json(notices);
  }

  // Students and parents: the "for everyone" notices of their tuition(s) ...
  let tuitionIds: string[] = [];
  if (user.role === "STUDENT") {
    tuitionIds = [user.tuitionId!];
  } else {
    const links = await prisma.parentStudent.findMany({
      where: { parentId: user.id, student: { status: { not: "INACTIVE" } } },
      select: { tuitionId: true },
      distinct: ["tuitionId"],
    });
    tuitionIds = links.map((link) => link.tuitionId);
  }
  const everyoneLists = await Promise.all(
    tuitionIds.map((id) => getEveryoneNotices(id)),
  );

  // ... plus the notices that were sent to this person on purpose
  const targeted = await prisma.notice.findMany({
    where: { forEveryone: false, recipients: { some: { userId: user.id } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const merged = [...everyoneLists.flat(), ...targeted].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  res.json(merged);
}

// ---------------------------------------------------------------
// Delete a notice
// ---------------------------------------------------------------
export async function deleteNotice(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const noticeId = req.params.id as string;

  const result = await prisma.notice.deleteMany({
    where: { id: noticeId, tuitionId },
  });
  if (result.count === 0) {
    throw new AppError(404, "Notice not found");
  }

  await deleteCache(everyoneCacheKey(tuitionId));
  res.json({ message: "Notice deleted" });
}
