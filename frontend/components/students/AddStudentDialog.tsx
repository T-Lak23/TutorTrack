"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { errorMessage } from "@/lib/utils";
import { useBatches } from "@/hooks/useBatches";
import { FileField } from "@/components/layout/FileField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const emptyForm = { name: "", email: "", parentName: "", parentEmail: "" };

export function AddStudentDialog() {
  const queryClient = useQueryClient();
  const { data: batches } = useBatches();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [batchIds, setBatchIds] = useState<string[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);

  const addStudent = useMutation({
    mutationFn: async () => {
      // Upload the photo to S3 first (if there is one), then save the student with the photo key
      const photoKey = photo ? await uploadFile(photo, "students") : undefined;
      await api.post("/students", { ...form, batchIds, photoKey });
    },
    onSuccess: () => {
      toast.success("Student added. Invite emails are on the way.");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-stats"] });
      setForm(emptyForm);
      setBatchIds([]);
      setPhoto(null);
      setOpen(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function toggleBatch(id: string) {
    setBatchIds(batchIds.includes(id) ? batchIds.filter((item) => item !== id) : [...batchIds, id]);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="h-4 w-4" />
          Add student
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Admit a new student</DialogTitle>
          <DialogDescription>The student and the parent each get an email to set up their login.</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            addStudent.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="s-name">Student name</Label>
              <Input id="s-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="s-email">Student email</Label>
              <Input id="s-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="p-name">Parent name</Label>
              <Input id="p-name" required value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="p-email">Parent email</Label>
              <Input id="p-email" type="email" required value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} />
            </div>
          </div>

          <div>
            <Label>Batches</Label>
            {batches && batches.length === 0 && <p className="text-sm text-muted-foreground">No batches yet. You can add the student to a batch later.</p>}
            <div className="flex flex-wrap gap-2">
              {batches?.map((batch) => (
                <label
                  key={batch.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${batchIds.includes(batch.id) ? "border-primary bg-secondary" : "bg-card"}`}
                >
                  <input type="checkbox" className="accent-[hsl(178,62%,22%)]" checked={batchIds.includes(batch.id)} onChange={() => toggleBatch(batch.id)} />
                  {batch.name}
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label>Photo (optional)</Label>
            <FileField file={photo} onChange={setPhoto} accept="image/jpeg,image/png,image/webp" label="Choose photo" />
          </div>

          <Button type="submit" className="w-full" loading={addStudent.isPending}>
            Admit student
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
