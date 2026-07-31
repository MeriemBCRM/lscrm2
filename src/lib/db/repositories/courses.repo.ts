import { createClient } from "@/lib/db/supabase/server";
import { NotFoundError } from "@/lib/errors";
import type { Tables, TablesInsert } from "@/types/database.generated";

import { mapPostgresError } from "./postgres-error";
import { rangeFor, toPaginated, type Paginated } from "./types";

export type Course = Tables<"courses"> & {
  teacher: Pick<Tables<"profiles">, "id" | "full_name" | "email"> | null;
};
export type NewCourseInput = Omit<TablesInsert<"courses">, "school_id" | "id">;
export type UpdateCourseInput = Partial<NewCourseInput>;

const RESOURCE = "Course";
const SELECT_WITH_TEACHER = "*, teacher:profiles(id, full_name, email)";

export const coursesRepo = {
  async list(
    schoolId: string,
    opts: {
      page: number;
      pageSize: number;
      search?: string;
      status?: Course["status"];
      teacherId?: string;
    },
  ): Promise<Paginated<Course>> {
    const supabase = await createClient();
    const [from, to] = rangeFor(opts);

    let query = supabase
      .from("courses")
      .select(SELECT_WITH_TEACHER, { count: "exact" })
      .eq("school_id", schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (opts.search) {
      query = query.or(`title.ilike.%${opts.search}%,language.ilike.%${opts.search}%,level.ilike.%${opts.search}%`);
    }
    if (opts.status) {
      query = query.eq("status", opts.status);
    }
    if (opts.teacherId) {
      query = query.eq("teacher_id", opts.teacherId);
    }

    const { data, error, count } = await query;
    if (error) mapPostgresError(error, RESOURCE);

    return toPaginated(data as unknown as Course[], count, opts);
  },

  async getById(schoolId: string, id: string): Promise<Course> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .select(SELECT_WITH_TEACHER)
      .eq("school_id", schoolId)
      .eq("id", id)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
    return data as unknown as Course;
  },

  async create(schoolId: string, data: NewCourseInput): Promise<Course> {
    const supabase = await createClient();
    const { data: created, error } = await supabase
      .from("courses")
      .insert({ ...data, school_id: schoolId })
      .select(SELECT_WITH_TEACHER)
      .single();
    if (error) mapPostgresError(error, RESOURCE);
    return created as unknown as Course;
  },

  async update(schoolId: string, id: string, data: UpdateCourseInput): Promise<Course> {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("courses")
      .update(data)
      .eq("school_id", schoolId)
      .eq("id", id)
      .select(SELECT_WITH_TEACHER)
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!updated) throw new NotFoundError(RESOURCE);
    return updated as unknown as Course;
  },

  async softDelete(schoolId: string, id: string): Promise<void> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .update({ deleted_at: new Date().toISOString() })
      .eq("school_id", schoolId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) mapPostgresError(error, RESOURCE);
    if (!data) throw new NotFoundError(RESOURCE);
  },
};
