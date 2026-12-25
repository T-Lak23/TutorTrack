"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { AttendanceMonth, AttendanceStatus } from "@/lib/types";
import { cn, formatDate, todayString } from "@/lib/utils";
import { AttendanceBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const dotColor: Record<AttendanceStatus, string> = {
  PRESENT: "bg-green-600 text-white",
  ABSENT: "bg-red-600 text-white",
  LATE: "bg-amber-500 text-white",
};

function shiftMonth(month: string, change: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + change, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// Shows one student's month: summary numbers, a calendar, and the list of classes.
export function AttendanceHistory({ studentId }: { studentId: string }) {
  const [month, setMonth] = useState(todayString().slice(0, 7));

  const { data, isLoading } = useQuery<AttendanceMonth>({
    queryKey: ["attendance", studentId, month],
    queryFn: async () => (await api.get(`/attendance/student/${studentId}`, { params: { month } })).data,
  });

  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const firstWeekday = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7; // Monday = 0
  const monthTitle = new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  // date text -> status (if two classes on one day, the first one is shown)
  const statusByDate = new Map<string, AttendanceStatus>();
  data?.records.forEach((record) => {
    if (!statusByDate.has(record.date)) statusByDate.set(record.date, record.status);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{monthTitle}</h2>
        <div className="flex gap-1">
          <Button size="icon" variant="outline" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Attendance", value: data.summary.total === 0 ? "-" : `${data.summary.percentage}%` },
              { label: "Present", value: data.summary.present },
              { label: "Late", value: data.summary.late },
              { label: "Absent", value: data.summary.absent },
            ].map((item) => (
              <Card key={item.label} className="p-4">
                <p className="font-serif text-2xl font-semibold">{item.value}</p>
                <p className="text-sm text-muted-foreground">{item.label}</p>
              </Card>
            ))}
          </div>

          <Card className="p-4">
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }).map((_, index) => (
                <div key={`empty-${index}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, index) => {
                const day = index + 1;
                const dateText = `${month}-${String(day).padStart(2, "0")}`;
                const status = statusByDate.get(dateText);
                const isToday = dateText === todayString();
                return (
                  <div
                    key={day}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-md text-sm",
                      status ? dotColor[status] : "bg-muted text-muted-foreground",
                      isToday && "ring-2 ring-highlight ring-offset-1"
                    )}
                    title={status ? status.toLowerCase() : undefined}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-green-600" />Present</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-amber-500" />Late</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-red-600" />Absent</span>
            </div>
          </Card>

          {data.records.length === 0 ? (
            <p className="text-sm text-muted-foreground">No classes were marked this month.</p>
          ) : (
            <Card className="divide-y">
              {[...data.records].reverse().map((record) => (
                <div key={record.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{formatDate(record.date)}</p>
                    <p className="text-sm text-muted-foreground">{record.batchName}</p>
                  </div>
                  <AttendanceBadge status={record.status} />
                </div>
              ))}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
