"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/utils";
import { Student } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ChangeParentDialog({ student, onClose }: { student: Student | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");

  const change = useMutation({
    mutationFn: async () => api.patch(`/students/${student!.id}/parent`, { parentName, parentEmail }),
    onSuccess: () => {
      toast.success("Parent updated. A new invite was sent.");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setParentName("");
      setParentEmail("");
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={student !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change parent for {student?.name}</DialogTitle>
          <DialogDescription>Only this email can follow the student. The old parent loses access.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            change.mutate();
          }}
        >
          <div>
            <Label htmlFor="new-p-name">Parent name</Label>
            <Input id="new-p-name" required value={parentName} onChange={(e) => setParentName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="new-p-email">Parent email</Label>
            <Input id="new-p-email" type="email" required value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" loading={change.isPending}>
            Save parent
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
