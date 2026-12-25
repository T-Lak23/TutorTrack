export type Role = "TEACHER" | "STUDENT" | "PARENT";
export type UserStatus = "INVITED" | "ACTIVE" | "INACTIVE";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  tuitionId: string | null;
  tuitionName: string | null;
}

export interface Batch {
  id: string;
  name: string;
  subject: string | null;
  startTime: string;
  days: string[];
  studentCount?: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  photoUrl: string | null;
  batches: { id: string; name: string }[];
  parent: { id: string; name: string; email: string; status: UserStatus } | null;
}

export interface Homework {
  id: string;
  batchId: string;
  batchName: string;
  title: string;
  description: string | null;
  dueDate: string;
  fileUrl: string | null;
}

export interface Notice {
  id: string;
  type: "HOLIDAY" | "CLASS_CANCELLED" | "GENERAL";
  title: string;
  message: string;
  date: string | null;
  audienceLabel?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: "ATTENDANCE" | "HOMEWORK" | "NOTICE" | "SYSTEM";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Child {
  id: string;
  name: string;
  tuitionName: string;
  photoUrl: string | null;
  batches: { id: string; name: string; startTime: string; days: string[] }[];
  today: { batchName: string; status: AttendanceStatus }[];
}

export interface AttendanceMonth {
  summary: { present: number; absent: number; late: number; total: number; percentage: number };
  records: { id: string; date: string; status: AttendanceStatus; batchName: string }[];
}
