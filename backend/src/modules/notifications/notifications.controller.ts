import { Request, Response } from "express";
import { prisma } from "../../config/prisma";

export async function listNotifications(req: Request, res: Response) {
  const userId = req.authUser!.id;

  const items = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  const unreadCount = await prisma.notification.count({ where: { userId, read: false } });

  res.json({ items, unreadCount });
}

export async function markAllRead(req: Request, res: Response) {
  await prisma.notification.updateMany({
    where: { userId: req.authUser!.id, read: false },
    data: { read: true },
  });
  res.json({ message: "All notifications marked as read" });
}
