"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Batch } from "@/lib/types";

export function useBatches(enabled = true) {
  return useQuery<Batch[]>({
    queryKey: ["batches"],
    queryFn: async () => (await api.get("/batches")).data,
    enabled,
  });
}
