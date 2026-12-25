import { Worker } from "bullmq";
import { bullConnection } from "../config/redis";
import { env } from "../config/env";
import { mailer } from "../config/mailer";
import { EmailJob } from "./email.types";
import { buildEmail } from "./email.templates";
import { runHomeworkReminder } from "./homeworkReminder";

// The worker takes jobs out of the queue, one by one, and does the real work.
export function startEmailWorker() {
  const worker = new Worker<EmailJob>(
    "emails",
    async (job) => {
      const data = job.data;

      if (data.type === "HOMEWORK_REMINDER") {
        await runHomeworkReminder(data.homeworkId);
        return;
      }

      const { subject, html } = buildEmail(data);
      const { error } = await mailer.emails.send({
        from: env.MAIL_FROM,
        to: data.to,
        subject,
        html,
      });
      if (error) throw new Error(`Resend failed: ${error.message}`);
    },
    { connection: bullConnection, concurrency: 5 },
  );

  worker.on("completed", (job) => {
    console.log(`[email] done: ${job.name}`);
  });

  worker.on("failed", (job, err) => {
    console.log(`[email] failed: ${job?.name} - ${err.message}`);
  });

  return worker;
}
