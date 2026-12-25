import { NotificationType } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { getIO } from "../socket/socket";

// Saves a notification (for the bell icon) AND pushes it live to the user's browser.
export async function notifyUser(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
) {
  const notification = await prisma.notification.create({
    data: { userId, type, title, message },
  });

  getIO().to(`user:${userId}`).emit("notification", notification);
  return notification;
}
