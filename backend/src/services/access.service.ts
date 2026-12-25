import { prisma } from "../config/prisma";
import type { AuthUser } from "../types/express";

// Can this logged-in user look at this student's data?
//  - teacher: only students of their own tuition
//  - student: only themselves
//  - parent:  only their own (linked) children
export async function canViewStudent(user: AuthUser, studentId: string) {
  if (user.role === "STUDENT") {
    return user.id === studentId;
  }

  if (user.role === "TEACHER") {
    const student = await prisma.user.findFirst({
      where: { id: studentId, role: "STUDENT", tuitionId: user.tuitionId },
    });
    return student !== null;
  }

  const link = await prisma.parentStudent.findFirst({
    where: { parentId: user.id, studentId, student: { status: { not: "INACTIVE" } } },
  });
  return link !== null;
}
