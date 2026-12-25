"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { AttendanceMonth, User } from "@/lib/types";
import { todayString } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { useHomework } from "@/hooks/useHomework";
import { useNotices } from "@/hooks/useNotices";
import { PageHeader } from "@/components/layout/PageHeader";
import { HomeworkCard } from "@/components/layout/HomeworkCard";
import { NoticeCard } from "@/components/layout/NoticeCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TodayClasses } from "./TodayClasses";

export function StudentDashboard({ user }: { user: User }) {
  const month = todayString().slice(0, 7);
  const { data: batches } = useBatches();
  const { data: homework } = useHomework();
  const { data: notices } = useNotices();
  const { data: attendance } = useQuery<AttendanceMonth>({
    queryKey: ["attendance", user.id, month],
    queryFn: async () => (await api.get(`/attendance/student/${user.id}`, { params: { month } })).data,
  });

  // Homework that is not past due yet, nearest first
  const today = todayString();
  const upcoming = (homework ?? []).filter((item) => item.dueDate >= today).slice(0, 3);

  return (
    <div>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Here is what is coming up." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <TodayClasses batches={batches ?? []} />

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Homework to finish</h2>
              <Link href="/homework" className="text-sm text-primary hover:underline">
                See all
              </Link>
            </div>
            {upcoming.length === 0 && <p className="rounded-lg border bg-card p-5 text-sm text-muted-foreground">Nothing due. Enjoy the free time.</p>}
            <div className="space-y-3">
              {upcoming.map((item) => (
                <HomeworkCard key={item.id} homework={item} />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>This month</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl font-semibold">{attendance && attendance.summary.total > 0 ? `${attendance.summary.percentage}%` : "-"}</p>
              <p className="text-sm text-muted-foreground">
                {attendance && attendance.summary.total > 0
                  ? `${attendance.summary.present + attendance.summary.late} of ${attendance.summary.total} classes attended`
                  : "No classes marked yet"}
              </p>
            </CardContent>
          </Card>
          {notices && notices[0] && <NoticeCard notice={notices[0]} />}
        </div>
      </div>
    </div>
  );
}
