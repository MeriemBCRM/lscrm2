"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/lib/auth/guards";
import { studentsRepo, type Student, type NewStudentInput } from "@/lib/db/repositories/students.repo";
import { type ActionResult, ok, toActionError } from "@/lib/errors";
import { parseInput } from "@/lib/domain/validation";

import { createStudentSchema, updateStudentSchema, type CreateStudentInput } from "../schemas/student";

const tag = (schoolId: string) => `students:${schoolId}`;

/** Blank text inputs (RHF always sends `""`, never `undefined`) become `null`
 * for nullable DB columns rather than being stored as empty strings. */
function toNewStudentInput(input: CreateStudentInput): NewStudentInput {
  return {
    first_name: input.first_name,
    last_name: input.last_name,
    email: input.email || null,
    phone: input.phone || null,
    date_of_birth: input.date_of_birth || null,
    address: input.address || null,
    status: input.status,
    notes: input.notes || null,
  };
}

export async function createStudent(raw: unknown): Promise<ActionResult<Student>> {
  try {
    const actor = await requirePermission("students:create");
    const input = parseInput(createStudentSchema, raw);
    const student = await studentsRepo.create(actor.schoolId!, toNewStudentInput(input));
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(student);
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateStudent(raw: unknown): Promise<ActionResult<Student>> {
  try {
    const actor = await requirePermission("students:edit");
    const input = parseInput(updateStudentSchema, raw);
    const student = await studentsRepo.update(actor.schoolId!, input.id, toNewStudentInput(input.data));
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(student);
  } catch (e) {
    return toActionError(e);
  }
}

export async function softDeleteStudent(id: string): Promise<ActionResult<null>> {
  try {
    const actor = await requirePermission("students:delete");
    const studentId = parseInput(z.string().uuid(), id);
    await studentsRepo.softDelete(actor.schoolId!, studentId);
    revalidateTag(tag(actor.schoolId!), "max");
    return ok(null);
  } catch (e) {
    return toActionError(e);
  }
}
