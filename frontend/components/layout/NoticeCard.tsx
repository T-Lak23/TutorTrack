import { CalendarOff, Megaphone, PartyPopper, Trash2 } from "lucide-react";
import { Notice } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const typeInfo = {
  HOLIDAY: { label: "Holiday", icon: PartyPopper, variant: "success" as const },
  CLASS_CANCELLED: { label: "Class cancelled", icon: CalendarOff, variant: "danger" as const },
  GENERAL: { label: "Notice", icon: Megaphone, variant: "default" as const },
};

export function NoticeCard({ notice, onDelete, showAudience }: { notice: Notice; onDelete?: () => void; showAudience?: boolean }) {
  const info = typeInfo[notice.type];

  return (
    <Card className="flex gap-4 p-4">
      <info.icon className="mt-1 h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{notice.title}</p>
          <Badge variant={info.variant}>{info.label}</Badge>
          {notice.date && <span className="text-sm text-muted-foreground">for {formatDate(notice.date)}</span>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{notice.message}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Posted {formatDate(notice.createdAt)}
          {showAudience && notice.audienceLabel && <> &middot; Sent to: {notice.audienceLabel}</>}
        </p>
      </div>
      {onDelete && (
        <button aria-label="Delete notice" onClick={onDelete} className="h-8 w-8 shrink-0 rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
          <Trash2 className="mx-auto h-4 w-4" />
        </button>
      )}
    </Card>
  );
}
