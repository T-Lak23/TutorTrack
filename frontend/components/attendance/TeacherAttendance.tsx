"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, Layers } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { AttendanceStatus } from "@/lib/types";
import { cn, errorMessage, todayString } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { EmptyState } from "@/components/layout/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface SheetStudent {
  id: string;
  name: string;
  status: AttendanceStatus | null;
}

const options: { value: AttendanceStatus; label: string; active: string }[] = [
  { value: "PRESENT", label: "Present", active: "border-green-700 bg-green-700 text-white" },
  { value: "LATE", label: "Late", active: "border-amber-600 bg-amber-500 text-white" },
  { value: "ABSENT", label: "Absent", active: "border-red-700 bg-red-600 text-white" },
];

export function TeacherAttendance() {
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const { data: batches, isLoading: batchesLoading } = useBatches();

  const [batchId, setBatchId] = useState(params.get("batch") ?? "");
  const [date, setDate] = useState(todayString());
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  // Pick the first batch if none was chosen
  useEffect(() => {
    if (!batchId && batches && batches.length > 0) setBatchId(batches[0].id);
  }, [batches, batchId]);

  const { data: sheet, isLoading } = useQuery<{ students: SheetStudent[] }>({
    queryKey: ["attendance-sheet", batchId, date],
    queryFn: async () => (await api.get(`/attendance/batch/${batchId}`, { params: { date } })).data,
    enabled: batchId !== "",
  });

  // When the sheet loads, copy what was already saved into our local "marks"
  useEffect(() => {
    if (!sheet) return;
    const saved: Record<string, AttendanceStatus> = {};
    sheet.students.forEach((student) => {
      if (student.status) saved[student.id] = student.status;
    });
    setMarks(saved);
  }, [sheet]);

  const save = useMutation({
    mutationFn: async () => {
      const records = Object.entries(marks).map(([studentId, status]) => ({ studentId, status }));
      await api.post("/attendance", { batchId, date, records });
    },
    onSuccess: () => {
      toast.success("Attendance saved. Parents have been told.");
      queryClient.invalidateQueries({ queryKey: ["attendance-sheet", batchId, date] });
      queryClient.invalidateQueries({ queryKey: ["teacher-stats"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function markAllPresent() {
    const everyone: Record<string, AttendanceStatus> = {};
    sheet?.students.forEach((student) => {
      everyone[student.id] = "PRESENT";
    });
    setMarks(everyone);
  }

  if (batchesLoading) return <Skeleton className="h-40 w-full" />;

  if (batches && batches.length === 0) {
    return <EmptyState icon={Layers} title="Create a batch first" text="Attendance is marked per batch. Create one from the Batches page." />;
  }

  const markedCount = Object.keys(marks).length;

  return (
    <div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="batch">Batch</Label>
          <Select id="batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            {batches?.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={date} max={todayString()} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {isLoading && <Skeleton className="h-40 w-full" />}

      {sheet && sheet.students.length === 0 && <p className="rounded-lg border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">No active students in this batch yet.</p>}

      {sheet && sheet.students.length > 0 && (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {markedCount} of {sheet.students.length} marked
            </p>
            <Button size="sm" variant="outline" onClick={markAllPresent}>
              <CheckCheck className="h-4 w-4" />
              Mark everyone present
            </Button>
          </div>

          <Card className="divide-y">
            {sheet.students.map((student) => (
              <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <p className="font-medium">{student.name}</p>
                <div className="flex gap-1.5" role="group" aria-label={`Attendance for ${student.name}`}>
                  {options.map((option) => (
                    <button
                      key={option.value}
                      aria-pressed={marks[student.id] === option.value}
                      onClick={() => setMarks({ ...marks, [student.id]: option.value })}
                      className={cn(
                        "h-9 rounded-md border px-3 text-sm font-medium",
                        marks[student.id] === option.value ? option.active : "bg-card text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </Card>

          <Button className="mt-5 w-full sm:w-auto" onClick={() => save.mutate()} loading={save.isPending} disabled={markedCount === 0}>
            Save attendance
          </Button>
        </>
      )}
    </div>
  );
}
