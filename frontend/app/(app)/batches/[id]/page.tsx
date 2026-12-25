"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage, formatTime } from "@/lib/utils";
import { Student } from "@/lib/types";
import { Avatar } from "@/components/layout/Avatar";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserStatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface BatchDetail {
  id: string;
  name: string;
  subject: string | null;
  startTime: string;
  days: string[];
  students: { id: string; name: string; email: string; status: "INVITED" | "ACTIVE" | "INACTIVE"; photoUrl: string | null }[];
}

export default function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const { data: batch, isLoading } = useQuery<BatchDetail>({
    queryKey: ["batch", id],
    queryFn: async () => (await api.get(`/batches/${id}`)).data,
  });

  const { data: allStudents } = useQuery<Student[]>({
    queryKey: ["students"],
    queryFn: async () => (await api.get("/students")).data,
    enabled: addOpen,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["batch", id] });
    queryClient.invalidateQueries({ queryKey: ["batches"] });
    queryClient.invalidateQueries({ queryKey: ["students"] });
  }

  const addStudents = useMutation({
    mutationFn: async () => api.post(`/batches/${id}/students`, { studentIds: picked }),
    onSuccess: () => {
      toast.success("Students added");
      refresh();
      setPicked([]);
      setAddOpen(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const removeStudent = useMutation({
    mutationFn: async (studentId: string) => api.delete(`/batches/${id}/students/${studentId}`),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteBatch = useMutation({
    mutationFn: async () => api.delete(`/batches/${id}`),
    onSuccess: () => {
      toast.success("Batch deleted");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      router.push("/batches");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (isLoading || !batch) return <Skeleton className="h-40 w-full" />;

  // Students who can still be added = everyone not already in this batch and not paused
  const inBatch = new Set(batch.students.map((student) => student.id));
  const available = (allStudents ?? []).filter((student) => !inBatch.has(student.id) && student.status !== "INACTIVE");

  return (
    <div>
      <Link href="/batches" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        All batches
      </Link>

      <PageHeader
        title={batch.name}
        description={`${batch.days.map((d) => d.charAt(0) + d.slice(1).toLowerCase()).join(", ")} at ${formatTime(batch.startTime)}`}
        action={
          <div className="flex gap-2">
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="h-4 w-4" />
                  Add students
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add students to {batch.name}</DialogTitle>
                  <DialogDescription>Pick from the students you have already admitted.</DialogDescription>
                </DialogHeader>
                {available.length === 0 && <p className="py-4 text-sm text-muted-foreground">Everyone is already in this batch. Admit new students from the Students page.</p>}
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {available.map((student) => (
                    <label key={student.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-muted">
                      <input
                        type="checkbox"
                        className="accent-[hsl(178,62%,22%)]"
                        checked={picked.includes(student.id)}
                        onChange={() => setPicked(picked.includes(student.id) ? picked.filter((p) => p !== student.id) : [...picked, student.id])}
                      />
                      <span className="text-sm">{student.name}</span>
                    </label>
                  ))}
                </div>
                <Button className="mt-4 w-full" onClick={() => addStudents.mutate()} loading={addStudents.isPending} disabled={picked.length === 0}>
                  Add {picked.length > 0 ? picked.length : ""} selected
                </Button>
              </DialogContent>
            </Dialog>

            <Button
              variant="outline"
              size="icon"
              aria-label="Delete batch"
              onClick={() => window.confirm("Delete this batch with all its attendance and homework?") && deleteBatch.mutate()}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {batch.students.length === 0 && <p className="rounded-lg border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">No students in this batch yet.</p>}

      <div className="space-y-2">
        {batch.students.map((student) => (
          <Card key={student.id} className="flex items-center gap-3 p-3">
            <Avatar name={student.name} photoUrl={student.photoUrl} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{student.name}</p>
              <p className="truncate text-sm text-muted-foreground">{student.email}</p>
            </div>
            <UserStatusBadge status={student.status} />
            <Button size="icon" variant="ghost" aria-label={`Remove ${student.name}`} onClick={() => removeStudent.mutate(student.id)}>
              <UserMinus className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
