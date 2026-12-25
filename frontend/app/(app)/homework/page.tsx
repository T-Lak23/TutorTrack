"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { errorMessage, todayString } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { useHomework } from "@/hooks/useHomework";
import { useAppSelector } from "@/store/hooks";
import { EmptyState } from "@/components/layout/EmptyState";
import { FileField } from "@/components/layout/FileField";
import { HomeworkCard } from "@/components/layout/HomeworkCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

function PostHomeworkDialog() {
  const queryClient = useQueryClient();
  const { data: batches } = useBatches();

  const [open, setOpen] = useState(false);
  const [batchId, setBatchId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const post = useMutation({
    mutationFn: async () => {
      // Upload to S3 first, then save the key with the homework
      const fileKey = file ? await uploadFile(file, "homework") : undefined;
      await api.post("/homework", { batchId: batchId || batches?.[0]?.id, title, description, dueDate, fileKey });
    },
    onSuccess: () => {
      toast.success("Homework posted. Students and parents have been told.");
      queryClient.invalidateQueries({ queryKey: ["homework"] });
      setTitle("");
      setDescription("");
      setDueDate("");
      setFile(null);
      setOpen(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          Post homework
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Post homework</DialogTitle>
          <DialogDescription>Everyone in the batch, and their parents, get an email. A reminder goes out the day before it is due.</DialogDescription>
        </DialogHeader>

        {batches && batches.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Create a batch first, then you can post homework for it.</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              post.mutate();
            }}
          >
            <div>
              <Label htmlFor="h-batch">Batch</Label>
              <Select id="h-batch" value={batchId || batches?.[0]?.id || ""} onChange={(e) => setBatchId(e.target.value)}>
                {batches?.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="h-title">Title</Label>
              <Input id="h-title" required placeholder="Exercise 4.2, questions 1 to 10" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="h-desc">Details (optional)</Label>
              <Textarea id="h-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="h-due">Due date</Label>
              <Input id="h-due" type="date" required min={todayString()} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <Label>Worksheet or photo (optional)</Label>
              <FileField file={file} onChange={setFile} accept="image/jpeg,image/png,image/webp,application/pdf" label="Attach file" />
            </div>
            <Button type="submit" className="w-full" loading={post.isPending}>
              Post homework
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function HomeworkPage() {
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const { data: homework, isLoading } = useHomework();
  const isTeacher = user?.role === "TEACHER";

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/homework/${id}`),
    onSuccess: () => {
      toast.success("Homework deleted");
      queryClient.invalidateQueries({ queryKey: ["homework"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div>
      <PageHeader
        title="Homework"
        description={isTeacher ? "What you have set for your batches." : "Nearest due date first."}
        action={isTeacher ? <PostHomeworkDialog /> : undefined}
      />

      {isLoading && <Skeleton className="h-32 w-full" />}

      {homework && homework.length === 0 && (
        <EmptyState icon={BookOpenCheck} title="No homework yet" text={isTeacher ? "Post homework for a batch and it shows up here." : "When the teacher posts homework, it will show up here."} />
      )}

      <div className="space-y-3">
        {homework?.map((item) => (
          <HomeworkCard key={item.id} homework={item} onDelete={isTeacher ? () => window.confirm("Delete this homework?") && remove.mutate(item.id) : undefined} />
        ))}
      </div>
    </div>
  );
}
