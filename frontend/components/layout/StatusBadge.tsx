import { Badge } from "@/components/ui/badge";
import { AttendanceStatus, UserStatus } from "@/lib/types";

export function AttendanceBadge({ status }: { status: AttendanceStatus | null }) {
  if (status === "PRESENT") return <Badge variant="success">Present</Badge>;
  if (status === "ABSENT") return <Badge variant="danger">Absent</Badge>;
  if (status === "LATE") return <Badge variant="warning">Late</Badge>;
  return <Badge variant="muted">Not marked</Badge>;
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>;
  if (status === "INVITED") return <Badge variant="warning">Invite sent</Badge>;
  return <Badge variant="muted">Paused</Badge>;
}
