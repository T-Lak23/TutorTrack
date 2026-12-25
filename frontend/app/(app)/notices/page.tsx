"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/utils";
import { Student } from "@/lib/types";
import { useBatches } from "@/hooks/useBatches";
import { useNotices } from "@/hooks/useNotices";
import { useAppSelector } from "@/store/hooks";
import { EmptyState } from "@/components/layout/EmptyState";
import { NoticeCard } from "@/components/layout/NoticeCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Audience = "EVERYONE" | "BATCHES" | "STUDENTS";
type SendTo = "BOTH" | "PARENTS" | "STUDENTS";

// Adds the id to the list if it is not there, removes it if it is
function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function SendNoticeDialog() {
  const queryClient = useQueryClient();
  const { data: batches } = useBatches();

  const [open, setOpen] = useState(false);
  const [type, setType] = useState("HOLIDAY");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");

  // New: who should get it?
  const [audience, setAudience] = useState<Audience>("EVERYONE");
  const [sendTo, setSendTo] = useState<SendTo>("BOTH");
  const [batchIds, setBatchIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);

  // We only load the student list when the teacher chooses "selected students"
  const { data: students } = useQuery<Student[]>({
    queryKey: ["students"],
    queryFn: async () => (await api.get("/students")).data,
    enabled: open && audience === "STUDENTS",
  });
  const activeStudents = (students ?? []).filter((student) => student.status !== "INACTIVE");

  const send = useMutation({
    mutationFn: async () =>
      api.post("/notices", {
        type,
        title,
        message,
        date: date || undefined,
        audience,
        sendTo,
        batchIds: audience === "BATCHES" ? batchIds : [],
        studentIds: audience === "STUDENTS" ? studentIds : [],
      }),
    onSuccess: () => {
      toast.success("Notice sent");
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      setTitle("");
      setMessage("");
      setDate("");
      setAudience("EVERYONE");
      setSendTo("BOTH");
      setBatchIds([]);
      setStudentIds([]);
      setOpen(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const nothingPicked = (audience === "BATCHES" && batchIds.length === 0) || (audience === "STUDENTS" && studentIds.length === 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Send className="h-4 w-4" />
          Send notice
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send a notice</DialogTitle>
          <DialogDescription>Choose who should get it. They are told by email and in the app.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            send.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="n-type">Type</Label>
              <Select id="n-type" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="HOLIDAY">Holiday</option>
                <option value="CLASS_CANCELLED">Class cancelled</option>
                <option value="GENERAL">General notice</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="n-date">Date it applies to (optional)</Label>
              <Input id="n-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          <div>
            <Label htmlFor="n-title">Title</Label>
            <Input id="n-title" required placeholder="No class on Friday" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="n-message">Message</Label>
            <Textarea id="n-message" required value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>

          {/* ---------- Who gets it ---------- */}
          <div className="space-y-4 rounded-lg border bg-muted/50 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="n-audience">Who</Label>
                <Select id="n-audience" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                  <option value="EVERYONE">Everyone in my tuition</option>
                  <option value="BATCHES">Selected batches</option>
                  <option value="STUDENTS">Selected students</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="n-sendto">Send to</Label>
                <Select id="n-sendto" value={sendTo} onChange={(e) => setSendTo(e.target.value as SendTo)}>
                  <option value="BOTH">Students and parents</option>
                  <option value="PARENTS">Parents only</option>
                  <option value="STUDENTS">Students only</option>
                </Select>
              </div>
            </div>

            {audience === "BATCHES" && (
              <div>
                <Label>Pick batches</Label>
                {batches && batches.length === 0 && <p className="text-sm text-muted-foreground">You have no batches yet.</p>}
                <div className="flex flex-wrap gap-2">
                  {batches?.map((batch) => (
                    <label
                      key={batch.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${batchIds.includes(batch.id) ? "border-primary bg-secondary" : "bg-card"}`}
                    >
                      <input type="checkbox" className="accent-[hsl(178,62%,22%)]" checked={batchIds.includes(batch.id)} onChange={() => setBatchIds(toggle(batchIds, batch.id))} />
                      {batch.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {audience === "STUDENTS" && (
              <div>
                <Label>{sendTo === "PARENTS" ? "Pick students (their parents get it)" : "Pick students"}</Label>
                {!students && <Skeleton className="h-16 w-full" />}
                {students && activeStudents.length === 0 && <p className="text-sm text-muted-foreground">You have no active students yet.</p>}
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border bg-card p-1">
                  {activeStudents.map((student) => (
                    <label key={student.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-muted">
                      <input type="checkbox" className="accent-[hsl(178,62%,22%)]" checked={studentIds.includes(student.id)} onChange={() => setStudentIds(toggle(studentIds, student.id))} />
                      <span className="text-sm">
                        {student.name}
                        {sendTo === "PARENTS" && student.parent && <span className="text-muted-foreground"> (parent: {student.parent.name})</span>}
                      </span>
                    </label>
                  ))}
                </div>
                {studentIds.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{studentIds.length} selected</p>}
              </div>
            )}
          </div>

          <Button type="submit" className="w-full" loading={send.isPending} disabled={nothingPicked}>
            Send notice
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function NoticesPage() {
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const { data: notices, isLoading } = useNotices();
  const isTeacher = user?.role === "TEACHER";

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/notices/${id}`),
    onSuccess: () => {
      toast.success("Notice deleted");
      queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div>
      <PageHeader title="Notices" description="Holidays, cancelled classes and other news." action={isTeacher ? <SendNoticeDialog /> : undefined} />

      {isLoading && <Skeleton className="h-32 w-full" />}

      {notices && notices.length === 0 && (
        <EmptyState icon={Megaphone} title="No notices yet" text={isTeacher ? "Send a holiday or class-cancelled notice and the right people are told at once." : "Holiday and class notices from the teacher will show up here."} />
      )}

      <div className="space-y-3">
        {notices?.map((notice) => (
          <NoticeCard
            key={notice.id}
            notice={notice}
            showAudience={isTeacher}
            onDelete={isTeacher ? () => window.confirm("Delete this notice?") && remove.mutate(notice.id) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
