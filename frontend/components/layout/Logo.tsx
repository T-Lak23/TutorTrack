import Link from "next/link";
import { CheckCheck } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-serif text-xl font-semibold">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <CheckCheck className="h-4 w-4" />
      </span>
      TutorTrack
    </Link>
  );
}
