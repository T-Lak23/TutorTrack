"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Pause, Play, Users, UserCog } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/utils";
import { Student } from "@/lib/types";
import { Avatar } from "@/components/layout/Avatar";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserStatusBadge } from "@/components/layout/StatusBadge";
import { AddStudentDialog } from "@/components/students/AddStudentDialog";
import { ChangeParentDialog } from "@/components/students/ChangeParentDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const [parentFor, setParentFor] = useState<Student | null>(null);

  const { data: students, isLoading } = useQuery<Student[]>({
    queryKey: ["students"],
    queryFn: async () => (await api.get("/students")).data,
  });

  const changeStatus = useMutation({
    mutationFn: async (input: { id: string; status: "ACTIVE" | "INACTIVE" }) => api.patch(`/students/${input.id}/status`, { status: input.status }),
    onSuccess: () => {
      toast.success("Student updated");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-stats"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const resendInvite = useMutation({
    mutationFn: async (id: string) => api.post(`/students/${id}/resend-invite`),
    onSuccess: () => toast.success("Invite sent again"),
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handlePause(student: Student) {
    if (window.confirm(`Pause ${student.name}? They will be logged out right away and cannot log in until you resume.`)) {
      changeStatus.mutate({ id: student.id, status: "INACTIVE" });
    }
  }

  return (
    <div>
      <PageHeader title="Students" description="Only students you add here can log in." action={<AddStudentDialog />} />

      {isLoading && <Skeleton className="h-32 w-full" />}

      {students && students.length === 0 && (
        <EmptyState icon={Users} title="No students yet" text="Add your first student. They and their parent will get an email to set up their login." action={<AddStudentDialog />} />
      )}

      <div className="space-y-3">
        {students?.map((student) => (
          <Card key={student.id} className="p-4">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={student.name} photoUrl={student.photoUrl} className="h-11 w-11" />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{student.name}</p>
                  <UserStatusBadge status={student.status} />
                </div>
                <p className="truncate text-sm text-muted-foreground">{student.email}</p>

                {student.parent && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Parent: {student.parent.name} ({student.parent.email}) {student.parent.status === "INVITED" && <span className="text-amber-700">- has not joined yet</span>}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {student.batches.length === 0 && <span className="text-xs text-muted-foreground">Not in any batch</span>}
                  {student.batches.map((batch) => (
                    <Badge key={batch.id} variant="muted">
                      {batch.name}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {student.status === "INVITED" && (
                  <Button size="sm" variant="outline" onClick={() => resendInvite.mutate(student.id)} disabled={resendInvite.isPending}>
                    <Mail className="h-4 w-4" />
                    Resend invite
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setParentFor(student)}>
                  <UserCog className="h-4 w-4" />
                  Change parent
                </Button>
                {student.status === "INACTIVE" ? (
                  <Button size="sm" variant="secondary" onClick={() => changeStatus.mutate({ id: student.id, status: "ACTIVE" })}>
                    <Play className="h-4 w-4" />
                    Resume
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => handlePause(student)}>
                    <Pause className="h-4 w-4" />
                    Pause
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <ChangeParentDialog student={parentFor} onClose={() => setParentFor(null)} />
    </div>
  );
}
