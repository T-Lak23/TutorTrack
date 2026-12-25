import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "passport";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";

import authRoutes from "./modules/auth/auth.routes";
import studentRoutes from "./modules/students/students.routes";
import batchRoutes from "./modules/batches/batches.routes";
import attendanceRoutes from "./modules/attendance/attendance.routes";
import homeworkRoutes from "./modules/homework/homework.routes";
import noticeRoutes from "./modules/notices/notices.routes";
import notificationRoutes from "./modules/notifications/notifications.routes";
import uploadRoutes from "./modules/uploads/uploads.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";

export const app = express();

// We sit behind the Next.js proxy, so trust it to tell us the real IP (needed for rate limiting)
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/homework", homeworkRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Must be the LAST one
app.use(errorHandler);
