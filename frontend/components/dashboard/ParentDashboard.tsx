"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Baby } from "lucide-react";
import { api } from "@/lib/api";
import { Child, User } from "@/lib/types";
import { formatTime, runsToday, todayString } from "@/lib/utils";
import { useNotices } from "@/hooks/useNotices";
import { Avatar } from "@/components/layout/Avatar";
import { EmptyState } from "@/components/layout/EmptyState";
import { NoticeCard } from "@/components/layout/NoticeCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { AttendanceBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function useChildren() {
  const today = todayString();
  return useQuery<Child[]>({
    queryKey: ["children", today],
    queryFn: async () => (await api.get("/dashboard/parent", { params: { date: today } })).data,
  });
}

export function ParentDashboard({ user }: { user: User }) {
  const { data: children, isLoading } = useChildren();
  const { data: notices } = useNotices();

  return (
    <div>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Today at a glance. This page updates by itself." />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {children && children.length === 0 && (
        <EmptyState icon={Baby} title="No children linked yet" text="Your child's teacher adds you with your email. If you expected to see a child here, ask them to check the email they used." />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {children?.map((child) => {
          const classesToday = child.batches.filter((batch) => runsToday(batch.days));
          return (
            <Card key={child.id} className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={child.name} photoUrl={child.photoUrl} className="h-12 w-12" />
                <div>
                  <p className="font-serif text-lg font-semibold">{child.name}</p>
                  <p className="text-sm text-muted-foreground">{child.tuitionName}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {classesToday.length === 0 && <p className="text-sm text-muted-foreground">No class today.</p>}
                {classesToday.map((batch) => {
                  const mark = child.today.find((item) => item.batchName === batch.name);
                  return (
                    <div key={batch.id} className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2">
                      <div>
                        <p className="text-sm font-medium">{batch.name}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(batch.startTime)}</p>
                      </div>
                      <AttendanceBadge status={mark?.status ?? null} />
                    </div>
                  );
                })}
              </div>

              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href={`/attendance?child=${child.id}`}>See attendance history</Link>
              </Button>
            </Card>
          );
        })}
      </div>

      {notices && notices.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Latest notices</h2>
          <div className="space-y-3">
            {notices.slice(0, 2).map((notice) => (
              <NoticeCard key={notice.id} notice={notice} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
