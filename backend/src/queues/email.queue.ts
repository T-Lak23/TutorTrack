import { Queue, JobsOptions } from "bullmq";
import { bullConnection } from "../config/redis";
import { EmailJob } from "./email.types";

export const emailQueue = new Queue<EmailJob>("emails", {
  connection: bullConnection,
  defaultJobOptions: {
    attempts: 3, // try 3 times if sending fails
    backoff: { type: "exponential", delay: 5000 }, // wait 5s, then 10s, then 20s
    removeOnComplete: 100, // keep only the last 100 finished jobs
    removeOnFail: 500,
  },
});

// Add ONE email to the queue
export async function queueEmail(job: EmailJob, options?: JobsOptions) {
  await emailQueue.add(job.type, job, options);
}

// Add MANY emails at once (for example: a holiday notice to 40 parents)
export async function queueManyEmails(jobs: EmailJob[]) {
  if (jobs.length === 0) return;
  await emailQueue.addBulk(jobs.map((job) => ({ name: job.type, data: job })));
}
