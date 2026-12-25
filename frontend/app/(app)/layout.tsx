"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { User } from "@/lib/types";
import { useSocket } from "@/hooks/useSocket";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setUser } from "@/store/authSlice";
import { AppShell } from "@/components/layout/AppShell";

// Every page inside (app) is protected by this layout.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const { data, isError } = useQuery<User>({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/me")).data.user,
    retry: false,
  });

  useEffect(() => {
    if (data) dispatch(setUser(data));
  }, [data, dispatch]);

  useEffect(() => {
    if (isError) router.replace("/login");
  }, [isError, router]);

  useSocket(user !== null);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
