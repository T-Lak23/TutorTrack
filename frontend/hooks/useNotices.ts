"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Notice } from "@/lib/types";

export function useNotices() {
  return useQuery<Notice[]>({
    queryKey: ["notices"],
    queryFn: async () => (await api.get("/notices")).data,
  });
}
