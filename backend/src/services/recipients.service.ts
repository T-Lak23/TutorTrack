import { prisma } from "../config/prisma";

export interface Recipient {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "PARENT";
  // For a parent: the names of their children who are part of this send. Empty for a student.
  childNames: string[];
}

type StudentWithParents = {
  id: string;
  name: string;
  email: string;
  asStudent: {
    parent: { id: string; name: string; email: string; status: string };
  }[];
};

// Takes students (with their parents loaded) and returns one flat list of people,
// without duplicates. A parent with two children appears only once, with both child names.
// The two flags decide if we want the students, the parents, or both.
function collectPeople(
  students: StudentWithParents[],
  includeStudents: boolean,
  includeParents: boolean,
) {
  const people = new Map<string, Recipient>();

  for (const student of students) {
    if (includeStudents) {
      people.set(student.id, {
        id: student.id,
        name: student.name,
        email: student.email,
        role: "STUDENT",
        childNames: [],
      });
    }

    if (includeParents) {
      for (const link of student.asStudent) {
        if (link.parent.status === "INACTIVE") continue;

        const parent = link.parent;
        const alreadyThere = people.get(parent.id);

        if (alreadyThere) {
          if (!alreadyThere.childNames.includes(student.name))
            alreadyThere.childNames.push(student.name);
        } else {
          people.set(parent.id, {
            id: parent.id,
            name: parent.name,
            email: parent.email,
            role: "PARENT",
            childNames: [student.name],
          });
        }
      }
    }
  }

  return Array.from(people.values());
}

// Everyone in the whole tuition: students and their parents
export async function getTuitionRecipients(tuitionId: string) {
  const students = await prisma.user.findMany({
    where: { tuitionId, role: "STUDENT", status: { not: "INACTIVE" } },
    include: { asStudent: { include: { parent: true } } },
  });
  return collectPeople(students, true, true);
}

// Everyone in one batch: its students and their parents
export async function getBatchRecipients(batchId: string) {
  const links = await prisma.batchStudent.findMany({
    where: { batchId, student: { status: { not: "INACTIVE" } } },
    include: {
      student: { include: { asStudent: { include: { parent: true } } } },
    },
  });
  return collectPeople(
    links.map((link) => link.student),
    true,
    true,
  );
}

// ---------------------------------------------------------------
// For notices: the teacher chooses WHO and WHICH GROUP
// ---------------------------------------------------------------
export type NoticeAudience = "EVERYONE" | "BATCHES" | "STUDENTS";
export type NoticeSendTo = "BOTH" | "PARENTS" | "STUDENTS";

export async function getNoticeRecipients(input: {
  tuitionId: string;
  audience: NoticeAudience;
  sendTo: NoticeSendTo;
  batchIds: string[];
  studentIds: string[];
}) {
  // Step 1: find the STUDENTS the notice is about
  const where: Record<string, unknown> = {
    tuitionId: input.tuitionId,
    role: "STUDENT",
    status: { not: "INACTIVE" },
  };
  if (input.audience === "BATCHES") {
    where.batchLinks = { some: { batchId: { in: input.batchIds } } };
  }
  if (input.audience === "STUDENTS") {
    where.id = { in: input.studentIds };
  }

  const students = await prisma.user.findMany({
    where,
    include: { asStudent: { include: { parent: true } } },
  });

  // Step 2: from those students, pick the people who should get it
  const includeStudents = input.sendTo !== "PARENTS";
  const includeParents = input.sendTo !== "STUDENTS";

  return {
    students,
    people: collectPeople(students, includeStudents, includeParents),
  };
}
