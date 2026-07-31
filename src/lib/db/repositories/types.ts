/** Shared repository-layer types. */

/**
 * `total` and `count` are intentional duplicates of the same number — the
 * frontend build (parallel session, see CONTRACTS.md §2) reads one or the
 * other inconsistently across different pages built at different times
 * (e.g. `admin/courses/page.tsx` reads `.count`, `teacher/courses/page.tsx`
 * reads `.total` for the exact same `listCourses` call). Rather than pick
 * one and leave the other broken, both are populated with the same value.
 */
export type Paginated<T> = {
  data: T[];
  total: number;
  count: number;
  page: number;
  pageSize: number;
};

export type PageOpts = {
  page: number;
  pageSize: number;
};

/** `.range()` is zero-indexed and inclusive on both ends. */
export function rangeFor({ page, pageSize }: PageOpts): [number, number] {
  const from = Math.max(page - 1, 0) * pageSize;
  const to = from + pageSize - 1;
  return [from, to];
}

export function toPaginated<T>(data: T[] | null, count: number | null, opts: PageOpts): Paginated<T> {
  const total = count ?? 0;
  return { data: data ?? [], total, count: total, page: opts.page, pageSize: opts.pageSize };
}
