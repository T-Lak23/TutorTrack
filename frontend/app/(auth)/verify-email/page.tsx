"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, MailCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Two modes:
//  /verify-email?email=...  -> "check your inbox" screen (after signup)
//  /verify-email?token=...  -> the link from the email, we verify it now
function VerifyEmail() {
  const params = useSearchParams();
  const token = params.get("token");
  const email = params.get("email");

  const [state, setState] = useState<"loading" | "success" | "failed">("loading");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const alreadyCalled = useRef(false); // React runs effects twice in dev. A link can be used only once.

  useEffect(() => {
    if (!token || alreadyCalled.current) return;
    alreadyCalled.current = true;

    api
      .post("/auth/verify-email", { token })
      .then(() => setState("success"))
      .catch((err) => {
        setMessage(errorMessage(err));
        setState("failed");
      });
  }, [token]);

  // Count down so the person cannot press "resend" again for 60 seconds
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function resend() {
    try {
      await api.post("/auth/resend-verification", { email });
      toast.success("New link sent. Check your inbox.");
      setCooldown(60);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (token) {
    return (
      <div className="text-center">
        {state === "loading" && <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />}
        {state === "success" && (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-green-700" />
            <h1 className="mt-4 text-2xl font-semibold">Email verified</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your account is ready.</p>
            <Button asChild className="mt-6">
              <Link href="/login">Log in</Link>
            </Button>
          </>
        )}
        {state === "failed" && (
          <>
            <XCircle className="mx-auto h-10 w-10 text-destructive" />
            <h1 className="mt-4 text-2xl font-semibold">This link did not work</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/login">Back to log in</Link>
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="text-center">
      <MailCheck className="mx-auto h-10 w-10 text-primary" />
      <h1 className="mt-4 text-2xl font-semibold">Check your inbox</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We sent a verification link to <span className="font-medium text-foreground">{email}</span>. It works for 24 hours.
      </p>
      {email && (
        <Button variant="outline" className="mt-6" onClick={resend} disabled={cooldown > 0}>
          {cooldown > 0 ? `Send again in ${cooldown}s` : "Send the email again"}
        </Button>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
