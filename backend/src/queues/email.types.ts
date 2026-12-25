// Every email we can send. The "type" tells the worker which template to use.

// Some emails read differently for a student and for a parent
export type Audience = "STUDENT" | "PARENT";

export type SendableEmail =
  | { type: "VERIFY_EMAIL"; to: string; name: string; link: string }
  | { type: "WELCOME"; to: string; name: string; link: string }
  | { type: "PASSWORD_RESET"; to: string; name: string; link: string }
  | {
      type: "STUDENT_INVITE";
      to: string;
      name: string;
      tuitionName: string;
      link: string;
    }
  | {
      type: "PARENT_INVITE";
      to: string;
      name: string;
      childName: string;
      tuitionName: string;
      link: string;
    }
  | {
      type: "ATTENDANCE_ALERT";
      to: string;
      name: string;
      childName: string;
      batchName: string;
      date: string;
      status: string;
    }
  | {
      type: "HOMEWORK_POSTED";
      to: string;
      name: string;
      role: Audience;
      childNames: string[];
      batchName: string;
      title: string;
      dueDate: string;
    }
  | {
      type: "HOMEWORK_DUE_SOON";
      to: string;
      name: string;
      role: Audience;
      childNames: string[];
      batchName: string;
      title: string;
      dueDate: string;
    }
  | {
      type: "NOTICE_POSTED";
      to: string;
      name: string;
      role: Audience;
      childNames: string[];
      noticeType: string;
      title: string;
      message: string;
    };

// This one is not an email. It is a delayed job that wakes up
// the day before the due date and then creates the reminder emails.
export type ReminderJob = { type: "HOMEWORK_REMINDER"; homeworkId: string };

export type EmailJob = SendableEmail | ReminderJob;
