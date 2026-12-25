"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Layers, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { DAY_CODES, errorMessage, formatTime } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

// Monday first, like a school timetable
const weekDays = DAY_CODES.slice(1).concat(DAY_CODES[0]);

function CreateBatchDialog({ trigger }: { trigger: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [startTime, setStartTime] = useState("17:00");
  const [days, setDays] = useState<string[]>([]);

  const create = useMutation({
    mutationFn: async () => api.post("/batches", { name, subject, startTime, days }),
    onSuccess: () => {
      toast.success("Batch created");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-stats"] });
      setName("");
      setSubject("");
      setDays([]);
      setOpen(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function toggleDay(day: string) {
    setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day]);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New batch</DialogTitle>
          <DialogDescription>A batch is a group of students who study together at the same time.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <div>
            <Label htmlFor="b-name">Batch name</Label>
            <Input id="b-name" required placeholder="Class 10 Maths" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="b-subject">Subject (optional)</Label>
              <Input id="b-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="b-time">Starts at</Label>
              <Input id="b-time" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Days</Label>
            <div className="flex flex-wrap gap-2">
              {weekDays.map((day) => (
                <button
                  type="button"
                  key={day}
                  aria-pressed={days.includes(day)}
                  onClick={() => toggleDay(day)}
                  className={`h-9 w-12 rounded-md border text-sm font-medium ${days.includes(day) ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}
                >
                  {day.charAt(0) + day.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full" loading={create.isPending} disabled={days.length === 0}>
            Create batch
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function BatchesPage() {
  const { data: batches, isLoading } = useBatches();

  const newButton = (
    <Button>
      <Plus className="h-4 w-4" />
      New batch
    </Button>
  );

  return (
    <div>
      <PageHeader title="Batches" description="Group your students by class and timing." action={<CreateBatchDialog trigger={newButton} />} />

      {isLoading && <Skeleton className="h-32 w-full" />}

      {batches && batches.length === 0 && (
        <EmptyState icon={Layers} title="No batches yet" text="Create a batch like 'Class 10 Maths, 5 PM'. Attendance and homework are set per batch." action={<CreateBatchDialog trigger={newButton} />} />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {batches?.map((batch) => (
          <Link key={batch.id} href={`/batches/${batch.id}`}>
            <Card className="h-full p-5 transition-colors hover:bg-muted/50">
              <p className="font-serif text-lg font-semibold">{batch.name}</p>
              {batch.subject && <p className="text-sm text-muted-foreground">{batch.subject}</p>}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {batch.days.map((day) => (
                  <Badge key={day} variant="default">
                    {day.charAt(0) + day.slice(1).toLowerCase()}
                  </Badge>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatTime(batch.startTime)}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {batch.studentCount ?? 0} students
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
