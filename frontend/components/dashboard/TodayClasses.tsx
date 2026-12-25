import Link from "next/link";
import { Clock } from "lucide-react";
import { Batch } from "@/lib/types";
import { formatTime, runsToday } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function TodayClasses({ batches, showAttendanceLink }: { batches: Batch[]; showAttendanceLink?: boolean }) {
  const todays = batches.filter((batch) => runsToday(batch.days)).sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Today&apos;s classes</CardTitle>
      </CardHeader>
      <CardContent>
        {todays.length === 0 && <p className="py-4 text-sm text-muted-foreground">No classes scheduled for today.</p>}
        <div className="divide-y">
          {todays.map((batch) => (
            <div key={batch.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{batch.name}</p>
                <p className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTime(batch.startTime)}
                </p>
              </div>
              {showAttendanceLink && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/attendance?batch=${batch.id}`}>Mark attendance</Link>
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
