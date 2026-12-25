import { cn } from "@/lib/utils";

// Shows the photo if there is one, otherwise the first letter of the name.
export function Avatar({ name, photoUrl, className }: { name: string; photoUrl?: string | null; className?: string }) {
  if (photoUrl) {
    return <img src={photoUrl} alt={name} className={cn("h-10 w-10 shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary font-medium text-secondary-foreground", className)}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
