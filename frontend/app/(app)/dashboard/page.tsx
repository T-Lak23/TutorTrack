"use client";

import { useAppSelector } from "@/store/hooks";
import { TeacherDashboard } from "@/components/dashboard/TeacherDashboard";
import { StudentDashboard } from "@/components/dashboard/StudentDashboard";
import { ParentDashboard } from "@/components/dashboard/ParentDashboard";

// One URL, three different home pages, chosen by role.
export default function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  if (!user) return null;

  if (user.role === "TEACHER") return <TeacherDashboard user={user} />;
  if (user.role === "STUDENT") return <StudentDashboard user={user} />;
  return <ParentDashboard user={user} />;
}
