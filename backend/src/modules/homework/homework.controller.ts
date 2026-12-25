import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { prettyDate, toDateOnly } from "../../utils/dates";
import { keyToUrl } from "../../config/s3";
import { queueManyEmails } from "../../queues/email.queue";
import {
  cancelHomeworkReminder,
  scheduleHomeworkReminder,
} from "../../queues/homeworkReminder";
import { getBatchRecipients } from "../../services/recipients.service";
import { notifyUser } from "../../services/notification.service";
import { joinNames } from "../../utils/text";

// ---------------------------------------------------------------
// Teacher posts homework
// ---------------------------------------------------------------
export async function createHomework(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const { batchId, title, description, dueDate, fileKey } = req.body;

  const batch = await prisma.batch.findFirst({
    where: { id: batchId, tuitionId },
  });
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }
  if (fileKey && !fileKey.startsWith(`${tuitionId}/`)) {
    throw new AppError(400, "Invalid file");
  }

  const homework = await prisma.homework.create({
    data: {
      tuitionId,
      batchId,
      title,
      description: description || null,
      dueDate: toDateOnly(dueDate),
      fileKey: fileKey ?? null,
    },
  });

  // Tell students and parents: bell notification now, email through the queue
  const people = await getBatchRecipients(batchId);
  const dueText = prettyDate(homework.dueDate);

  for (const person of people) {
    const bellTitle =
      person.role === "PARENT"
        ? `New homework for ${joinNames(person.childNames)}`
        : "New homework";
    await notifyUser(
      person.id,
      "HOMEWORK",
      bellTitle,
      `${title} (${batch.name}), due ${dueText}`,
    );
  }
  await queueManyEmails(
    people.map((person) => ({
      type: "HOMEWORK_POSTED" as const,
      to: person.email,
      name: person.name,
      role: person.role,
      childNames: person.childNames,
      batchName: batch.name,
      title,
      dueDate: dueText,
    })),
  );

  // A delayed job: the reminder email goes out the day before the due date
  await scheduleHomeworkReminder(homework.id, homework.dueDate);

  res.status(201).json(homework);
}

// ---------------------------------------------------------------
// List homework. What you see depends on who you are.
// ---------------------------------------------------------------
export async function listHomework(req: Request, res: Response) {
  const user = req.authUser!;
  const batchIdFilter =
    typeof req.query.batchId === "string" ? req.query.batchId : undefined;

  let where;

  if (user.role === "TEACHER") {
    where = {
      tuitionId: user.tuitionId!,
      ...(batchIdFilter ? { batchId: batchIdFilter } : {}),
    };
  } else {
    // Students: their own batches. Parents: the batches of their children.
    const studentIds =
      user.role === "STUDENT"
        ? [user.id]
        : (
            await prisma.parentStudent.findMany({
              where: {
                parentId: user.id,
                student: { status: { not: "INACTIVE" } },
              },
            })
          ).map((link) => link.studentId);

    const batchLinks = await prisma.batchStudent.findMany({
      where: { studentId: { in: studentIds } },
    });
    where = { batchId: { in: batchLinks.map((link) => link.batchId) } };
  }

  const homework = await prisma.homework.findMany({
    where,
    include: { batch: true },
    orderBy: { dueDate: "asc" },
    take: 100,
  });

  const result = await Promise.all(
    homework.map(async (item) => ({
      id: item.id,
      batchId: item.batchId,
      batchName: item.batch.name,
      title: item.title,
      description: item.description,
      dueDate: item.dueDate.toISOString().slice(0, 10),
      fileUrl: await keyToUrl(item.fileKey), // a fresh viewing link for the S3 file
    })),
  );

  res.json(result);
}

// ---------------------------------------------------------------
// Delete homework
// ---------------------------------------------------------------
export async function deleteHomework(req: Request, res: Response) {
  const tuitionId = req.authUser!.tuitionId!;
  const homeworkId = req.params.id as string;

  const result = await prisma.homework.deleteMany({
    where: { id: homeworkId, tuitionId },
  });
  if (result.count === 0) {
    throw new AppError(404, "Homework not found");
  }

  await cancelHomeworkReminder(homeworkId);
  res.json({ message: "Homework deleted" });
}
