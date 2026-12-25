"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { PageHeader } from "@/components/layout/PageHeader";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { AttendanceHistory } from "@/components/attendance/AttendanceHistory";
import { TeacherAttendance } from "@/components/attendance/TeacherAttendance";
import { useChildren } from "@/components/dashboard/ParentDashboard";

// A parent can have more than one child, so they pick whose attendance to see
function ParentAttendance() {
  const params = useSearchParams();
  const { data: children } = useChildren();
  const [chosen, setChosen] = useState(params.get("child") ?? "");

  if (!children || children.length === 0) {
    return <p className="text-sm text-muted-foreground">No children linked yet.</p>;
  }

  const childId = chosen || children[0].id;

  return (
    <div className="space-y-6">
      {children.length > 1 && (
        <div className="max-w-xs">
          <Label htmlFor="child">Child</Label>
          <Select id="child" value={childId} onChange={(e) => setChosen(e.target.value)}>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <AttendanceHistory studentId={childId} />
    </div>
  );
}

function AttendanceContent() {
  const user = useAppSelector((state) => state.auth.user);
  if (!user) return null;

  if (user.role === "TEACHER") {
    return (
      <>
        <PageHeader title="Attendance" description="Mark the class. Parents are alerted as soon as you save." />
        <TeacherAttendance />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Attendance" description={user.role === "STUDENT" ? "Your classes, month by month." : "Your child's classes, month by month."} />
      {user.role === "STUDENT" ? <AttendanceHistory studentId={user.id} /> : <ParentAttendance />}
    </>
  );
}

export default function AttendancePage() {
  return (
    <Suspense>
      <AttendanceContent />
    </Suspense>
  );
}
