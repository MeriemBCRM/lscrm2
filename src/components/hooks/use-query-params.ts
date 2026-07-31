"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Filter/sort/page state lives in the URL, never component state — this is
 * what makes server-side pagination actually work and what makes a
 * filtered list shareable/bookmarkable (CONTRACTS.md §8.3).
 *
 * `setParams` merges the given entries into the current search params;
 * a `null`/empty value removes the key. Any key not explicitly listed in
 * `resetKeys` (defaults to removing `page`) is left untouched, so setting a
 * filter always snaps pagination back to page 1.
 */
export function useQueryParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParams = useCallback(
    (patch: Record<string, string | number | null | undefined>, opts: { resetPage?: boolean } = {}) => {
      const { resetPage = true } = opts;
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === undefined || value === "") {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      }

      if (resetPage && !("page" in patch)) {
        params.delete("page");
      }

      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  return { searchParams, setParams };
}
