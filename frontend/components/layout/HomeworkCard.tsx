import { Paperclip, Trash2 } from "lucide-react";
import { Homework } from "@/lib/types";
import { formatDate, todayString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

function dueBadge(dueDate: string) {
  const today = new Date(todayString() + "T00:00:00").getTime();
  const due = new Date(dueDate + "T00:00:00").getTime();
  const days = Math.round((due - today) / 86400000);

  if (days < 0) return <Badge variant="muted">Past due</Badge>;
  if (days === 0) return <Badge variant="danger">Due today</Badge>;
  if (days === 1) return <Badge variant="warning">Due tomorrow</Badge>;
  return <Badge variant="default">Due {formatDate(dueDate)}</Badge>;
}

export function HomeworkCard({ homework, onDelete }: { homework: Homework; onDelete?: () => void }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{homework.title}</p>
          <p className="text-sm text-muted-foreground">{homework.batchName}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {dueBadge(homework.dueDate)}
          {onDelete && (
            <button aria-label="Delete homework" onClick={onDelete} className="h-8 w-8 rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
              <Trash2 className="mx-auto h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      {homework.description && <p className="mt-3 whitespace-pre-line text-sm">{homework.description}</p>}
      {homework.fileUrl && (
        <a
          href={homework.fileUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <Paperclip className="h-4 w-4" />
          Open attachment
        </a>
      )}
    </Card>
  );
}
