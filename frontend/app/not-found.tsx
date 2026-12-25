import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center px-5 py-5">
        <Logo />
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 py-16 text-center">
        <p className="font-serif text-7xl font-semibold leading-none text-primary sm:text-8xl">
          404
        </p>
        <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">
          This page skipped class.
        </h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          The page you are looking for does not exist — the link may be old, or
          it was moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
