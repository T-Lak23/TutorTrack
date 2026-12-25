import { User } from "../../generated/prisma/client";
import { env } from "../../config/env";
import { INVITE_HOURS } from "../../config/constants";
import { queueEmail } from "../../queues/email.queue";
import { createVerificationToken } from "../auth/auth.service";
import { notifyUser } from "../../services/notification.service";

// Sends the "set your password" email to a new student
export async function inviteStudent(student: User, tuitionName: string) {
  const token = await createVerificationToken(
    student.id,
    "SET_PASSWORD",
    INVITE_HOURS,
  );
  await queueEmail({
    type: "STUDENT_INVITE",
    to: student.email,
    name: student.name,
    tuitionName,
    link: `${env.FRONTEND_URL}/set-password?type=invite&token=${token}`,
  });
}

// Sends the invite to a parent.
// If the parent already has an account, we only tell them about the new child.
export async function inviteParent(
  parent: User,
  childName: string,
  tuitionName: string,
) {
  if (parent.status === "INVITED") {
    const token = await createVerificationToken(
      parent.id,
      "PARENT_INVITE",
      INVITE_HOURS,
    );
    await queueEmail({
      type: "PARENT_INVITE",
      to: parent.email,
      name: parent.name,
      childName,
      tuitionName,
      link: `${env.FRONTEND_URL}/set-password?type=invite&token=${token}`,
    });
  } else {
    await notifyUser(
      parent.id,
      "SYSTEM",
      "New child added",
      `${childName} was added to ${tuitionName}.`,
    );
  }
}
