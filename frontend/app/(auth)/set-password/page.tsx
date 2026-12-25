"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Used by three emails: student invite, parent invite, forgot password.
function SetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const isReset = params.get("type") === "reset";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("The two passwords are not the same.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/set-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-green-700" />
        <h1 className="mt-4 text-2xl font-semibold">Password saved</h1>
        <p className="mt-2 text-sm text-muted-foreground">You can log in now.</p>
        <Button asChild className="mt-6">
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold">{isReset ? "Choose a new password" : "Set your password"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {isReset ? "Pick something you have not used before." : "This finishes your account. You will use it every time you log in."}
      </p>

      {error && (
        <div className="mt-4 flex gap-2 rounded-md border border-destructive/30 bg-red-50 p-3 text-sm text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" required minLength={8} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="confirm">Type it again</Label>
          <Input id="confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" loading={loading} disabled={!token}>
          Save password
        </Button>
      </form>
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}
