"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createSocket } from "@/lib/socket";
import { api } from "@/lib/api";
import { AppNotification } from "@/lib/types";
import { useAppDispatch } from "@/store/hooks";
import { addNotification } from "@/store/notificationSlice";

// Opens the live connection once the user is logged in.
export function useSocket(enabled: boolean) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    const socket = createSocket();

    socket.on("notification", (notification: AppNotification) => {
      dispatch(addNotification(notification));
      toast(notification.title, { description: notification.message });

      // Refresh the data on screen that this notification is about
      if (notification.type === "ATTENDANCE") {
        queryClient.invalidateQueries({ queryKey: ["children"] });
        queryClient.invalidateQueries({ queryKey: ["attendance"] });
      }
      if (notification.type === "HOMEWORK") queryClient.invalidateQueries({ queryKey: ["homework"] });
      if (notification.type === "NOTICE") queryClient.invalidateQueries({ queryKey: ["notices"] });
    });

    // If the login token was old, this call refreshes it, and the socket's next retry works.
    socket.on("connect_error", () => {
      api.get("/auth/me").catch(() => {});
    });

    return () => {
      socket.disconnect();
    };
  }, [enabled, dispatch, queryClient]);
}
