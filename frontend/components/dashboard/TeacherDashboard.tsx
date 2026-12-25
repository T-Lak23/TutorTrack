"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, Layers, Megaphone, UserCheck, UserPlus, Users, UserX } from "lucide-react";
import { api } from "@/lib/api";
import { User } from "@/lib/types";
import { todayString } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TodayClasses } from "./TodayClasses";

interface Stats {
  students: number;
  batches: number;
  pendingInvites: number;
  absentToday: number;
}

export function TeacherDashboard({ user }: { user: User }) {
  const today = todayString();
  const { data: stats } = useQuery<Stats>({
    queryKey: ["teacher-stats", today],
    queryFn: async () => (await api.get("/dashboard/teacher", { params: { date: today } })).data,
  });
  const { data: batches } = useBatches();

  const cards = [
    { label: "Active students", value: stats?.students, icon: Users },
    { label: "Batches", value: stats?.batches, icon: Layers },
    { label: "Absent today", value: stats?.absentToday, icon: UserX },
    { label: "Invites waiting", value: stats?.pendingInvites, icon: UserCheck },
  ];

  const shortcuts = [
    { href: "/students", label: "Add a student", icon: UserPlus },
    { href: "/homework", label: "Post homework", icon: BookOpenCheck },
    { href: "/notices", label: "Send a notice", icon: Megaphone },
  ];

  return (
    <div>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description={user.tuitionName ?? ""} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="p-4">
            <card.icon className="h-4 w-4 text-primary" />
            {card.value === undefined ? <Skeleton className="mt-3 h-8 w-12" /> : <p className="mt-2 font-serif text-3xl font-semibold">{card.value}</p>}
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayClasses batches={batches ?? []} showAttendanceLink />
        </div>
        <Card className="h-fit p-2">
          {shortcuts.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium hover:bg-muted">
              <item.icon className="h-4 w-4 text-primary" />
              {item.label}
            </Link>
          ))}
        </Card>
      </div>
    </div>
  );
}
