"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Homework } from "@/lib/types";

export function useHomework() {
  return useQuery<Homework[]>({
    queryKey: ["homework"],
    queryFn: async () => (await api.get("/homework")).data,
  });
}
