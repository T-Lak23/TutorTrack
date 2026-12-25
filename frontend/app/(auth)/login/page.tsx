"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import { cn, errorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginRole = "TEACHER" | "STUDENT" | "PARENT";

const roles: { value: LoginRole; label: string }[] = [
  { value: "TEACHER", label: "Teacher" },
  { value: "STUDENT", label: "Student" },
  { value: "PARENT", label: "Parent" },
];

// Texts for the errors that the Google callback sends back in the URL
const googleErrors: Record<string, string> = {
  google_failed: "Google sign-in did not work. Please try again.",
  google_email_not_verified: "Your Google email is not verified.",
  parent_not_registered: "This Google email is not registered with your child's tuition. Ask the teacher to add this exact email.",
  wrong_role: "This email is already used for a different kind of account.",
  account_inactive: "Your account is inactive. Please contact your tuition teacher.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const urlError = params.get("error");

  const [role, setRole] = useState<LoginRole>("TEACHER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(urlError ? googleErrors[urlError] || "Sign-in failed." : "");
  const [loading, setLoading] = useState(false);

  // If the person is already logged in, skip this page
  useEffect(() => {
    api.get("/auth/me").then(() => router.replace("/dashboard")).catch(() => {});
  }, [router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/login", { email, password });
      router.push("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const showGoogle = role !== "STUDENT";

  return (
    <div>
      <h1 className="text-3xl font-semibold">Welcome back</h1>
      <p className="mt-2 text-sm text-muted-foreground">Log in to see attendance, homework and notices.</p>

      <div className="mt-6 grid grid-cols-3 rounded-lg border bg-muted p-1" role="tablist">
        {roles.map((item) => (
          <button
            key={item.value}
            role="tab"
            aria-selected={role === item.value}
            onClick={() => setRole(item.value)}
            className={cn(
              "rounded-md py-2 text-sm font-medium",
              role === item.value ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {role === "STUDENT" && (
        <p className="mt-3 text-sm text-muted-foreground">Your teacher adds you and emails you a link to set your password.</p>
      )}
      {role === "PARENT" && (
        <p className="mt-3 text-sm text-muted-foreground">Use the same email your child&apos;s teacher added.</p>
      )}

      {error && (
        <div className="mt-4 flex gap-2 rounded-md border border-destructive/30 bg-red-50 p-3 text-sm text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="mb-1.5 text-sm text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>

      {showGoogle && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          {/* A normal link, not an API call: the browser goes to Google and comes back */}
          <Button asChild variant="outline" className="w-full">
            <a href={role === "PARENT" ? "/api/auth/google/parent" : "/api/auth/google/teacher"}>Continue with Google</a>
          </Button>
        </>
      )}

      {role === "TEACHER" && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          New tuition?{" "}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
