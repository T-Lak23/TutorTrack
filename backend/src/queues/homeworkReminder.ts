import { prisma } from "../config/prisma";
import { REMINDER_HOUR_UTC } from "../config/constants";
import { getBatchRecipients } from "../services/recipients.service";
import { notifyUser } from "../services/notification.service";
import { emailQueue, queueEmail, queueManyEmails } from "./email.queue";
import { prettyDate } from "../utils/dates";
import { joinNames } from "../utils/text";

function reminderJobId(homeworkId: string) {
  return `homework-reminder-${homeworkId}`;
}

// Called when the teacher posts homework.
// Plans ONE job that wakes up the day before the due date.
export async function scheduleHomeworkReminder(
  homeworkId: string,
  dueDate: Date,
) {
  // due date 00:00 UTC, minus 1 day, plus 12 hours = the day before at 12:00 UTC
  const reminderTime =
    dueDate.getTime() -
    24 * 60 * 60 * 1000 +
    REMINDER_HOUR_UTC * 60 * 60 * 1000;
  const delay = reminderTime - Date.now();

  if (delay <= 0) return; // too late for a reminder, skip it

  await queueEmail(
    { type: "HOMEWORK_REMINDER", homeworkId },
    { delay, jobId: reminderJobId(homeworkId) },
  );
}

// Called when the teacher deletes the homework. The planned job is removed.
export async function cancelHomeworkReminder(homeworkId: string) {
  const job = await emailQueue.getJob(reminderJobId(homeworkId));
  if (job) await job.remove();
}

// Runs when the delayed job wakes up
export async function runHomeworkReminder(homeworkId: string) {
  const homework = await prisma.homework.findUnique({
    where: { id: homeworkId },
    include: { batch: true },
  });
  if (!homework) return; // deleted in the meantime

  const people = await getBatchRecipients(homework.batchId);
  const dueText = prettyDate(homework.dueDate);

  for (const person of people) {
    const bellTitle =
      person.role === "PARENT"
        ? `Homework due tomorrow for ${joinNames(person.childNames)}`
        : "Homework due tomorrow";
    await notifyUser(
      person.id,
      "HOMEWORK",
      bellTitle,
      `${homework.title} (${homework.batch.name}) is due on ${dueText}`,
    );
  }

  await queueManyEmails(
    people.map((person) => ({
      type: "HOMEWORK_DUE_SOON" as const,
      to: person.email,
      name: person.name,
      role: person.role,
      childNames: person.childNames,
      batchName: homework.batch.name,
      title: homework.title,
      dueDate: dueText,
    })),
  );
}
