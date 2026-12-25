import { env } from "../config/env";
import { joinNames } from "../utils/text";
import { SendableEmail } from "./email.types";

// User text goes inside HTML, so we make it safe first.
function safe(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// One simple frame used by every email
function frame(
  heading: string,
  body: string,
  button?: { text: string; link: string },
) {
  const buttonHtml = button
    ? `<p style="margin:24px 0">
         <a href="${button.link}" style="background:#0f5c5c;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">${button.text}</a>
       </p>
       <p style="font-size:12px;color:#6b7280">Button not working? Copy this link:<br>${button.link}</p>`
    : "";

  return `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#1f2933">
      <p style="font-size:18px;font-weight:bold;color:#0f5c5c;margin:0 0 20px">TutorTrack</p>
      <h2 style="margin:0 0 12px">${heading}</h2>
      ${body}
      ${buttonHtml}
    </div>`;
}

export function buildEmail(job: SendableEmail): {
  subject: string;
  html: string;
} {
  switch (job.type) {
    case "VERIFY_EMAIL":
      return {
        subject: "Verify your email",
        html: frame(
          "Verify your email",
          `<p>Hi ${safe(job.name)}, please confirm your email to start using TutorTrack. This link works for 24 hours.</p>`,
          {
            text: "Verify email",
            link: job.link,
          },
        ),
      };

    case "WELCOME":
      return {
        subject: "Welcome to TutorTrack",
        html: frame(
          "You are all set",
          `<p>Hi ${safe(job.name)}, your email is verified. You can now create batches and add students.</p>`,
          {
            text: "Open dashboard",
            link: job.link,
          },
        ),
      };

    case "PASSWORD_RESET":
      return {
        subject: "Reset your password",
        html: frame(
          "Reset your password",
          `<p>Hi ${safe(job.name)}, use the button below to choose a new password. This link works for 1 hour. If you did not ask for this, you can ignore this email.</p>`,
          {
            text: "Choose new password",
            link: job.link,
          },
        ),
      };

    case "STUDENT_INVITE":
      return {
        subject: `${job.tuitionName} added you on TutorTrack`,
        html: frame(
          "You are admitted",
          `<p>Hi ${safe(job.name)}, <b>${safe(job.tuitionName)}</b> has added you. Set a password to see your homework, holidays and attendance.</p>`,
          {
            text: "Set my password",
            link: job.link,
          },
        ),
      };

    case "PARENT_INVITE":
      return {
        subject: `Follow ${job.childName}'s tuition on TutorTrack`,
        html: frame(
          "Follow your child's tuition",
          `<p>Hi ${safe(job.name)}, <b>${safe(job.tuitionName)}</b> added you as the parent of <b>${safe(job.childName)}</b>. You will get an alert whenever attendance is marked, plus homework and holiday updates.</p>`,
          { text: "Set up my account", link: job.link },
        ),
      };

    case "ATTENDANCE_ALERT":
      return {
        subject: `${job.childName} was marked ${job.status.toLowerCase()}`,
        html: frame(
          `${safe(job.childName)} was marked ${safe(job.status.toLowerCase())}`,
          `<p>Hi ${safe(job.name)}, <b>${safe(job.childName)}</b> was marked <b>${safe(job.status.toLowerCase())}</b> in <b>${safe(job.batchName)}</b> on ${safe(job.date)}.</p>`,
          { text: "See attendance", link: `${env.FRONTEND_URL}/attendance` },
        ),
      };

    case "HOMEWORK_POSTED": {
      // A parent hears about THEIR CHILD's homework. A student hears about their own.
      if (job.role === "PARENT") {
        const children = joinNames(job.childNames) || "your child";
        return {
          subject: `New homework for ${children}: ${job.title}`,
          html: frame(
            `New homework for ${safe(children)}`,
            `<p>Hi ${safe(job.name)}, new homework was posted for <b>${safe(children)}</b> in <b>${safe(job.batchName)}</b>:</p><p><b>${safe(job.title)}</b><br>Due on ${safe(job.dueDate)}</p>`,
            { text: "View homework", link: `${env.FRONTEND_URL}/homework` },
          ),
        };
      }
      return {
        subject: `New homework: ${job.title}`,
        html: frame(
          "You have new homework",
          `<p>Hi ${safe(job.name)}, your teacher posted new homework in <b>${safe(job.batchName)}</b>:</p><p><b>${safe(job.title)}</b><br>Due on ${safe(job.dueDate)}</p>`,
          { text: "View homework", link: `${env.FRONTEND_URL}/homework` },
        ),
      };
    }

    case "HOMEWORK_DUE_SOON": {
      if (job.role === "PARENT") {
        const children = joinNames(job.childNames) || "your child";
        return {
          subject: `Homework due tomorrow for ${children}: ${job.title}`,
          html: frame(
            `Homework due tomorrow for ${safe(children)}`,
            `<p>Hi ${safe(job.name)}, a reminder that homework for <b>${safe(children)}</b> in <b>${safe(job.batchName)}</b> is due tomorrow:</p><p><b>${safe(job.title)}</b><br>Due on ${safe(job.dueDate)}</p>`,
            { text: "View homework", link: `${env.FRONTEND_URL}/homework` },
          ),
        };
      }
      return {
        subject: `Homework due tomorrow: ${job.title}`,
        html: frame(
          "Your homework is due tomorrow",
          `<p>Hi ${safe(job.name)}, a reminder for <b>${safe(job.batchName)}</b>:</p><p><b>${safe(job.title)}</b><br>Due on ${safe(job.dueDate)}</p>`,
          { text: "View homework", link: `${env.FRONTEND_URL}/homework` },
        ),
      };
    }

    case "NOTICE_POSTED": {
      // The notice itself is the same. Only the greeting line changes for parents.
      const intro =
        job.role === "PARENT"
          ? `Hi ${safe(job.name)}, the tuition sent this notice for <b>${safe(joinNames(job.childNames) || "your child")}</b>:`
          : `Hi ${safe(job.name)}, your tuition sent this notice:`;
      return {
        subject: job.title,
        html: frame(
          safe(job.title),
          `<p>${intro}</p><p>${safe(job.message)}</p>`,
          {
            text: "Open TutorTrack",
            link: `${env.FRONTEND_URL}/notices`,
          },
        ),
      };
    }
  }
}
