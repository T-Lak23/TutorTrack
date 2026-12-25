"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarCheck,
  BookOpenCheck,
  Megaphone,
  Info,
} from "lucide-react";
import { api } from "@/lib/api";
import { AppNotification } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { markAllRead, setNotifications } from "@/store/notificationSlice";

const icons = {
  ATTENDANCE: CalendarCheck,
  HOMEWORK: BookOpenCheck,
  NOTICE: Megaphone,
  SYSTEM: Info,
};

function timeAgo(dateText: string) {
  const minutes = Math.floor(
    (Date.now() - new Date(dateText).getTime()) / 60000,
  );
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export function NotificationBell() {
  const dispatch = useAppDispatch();
  const { items, unreadCount } = useAppSelector((state) => state.notifications);
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Load the saved notifications once. After that, the socket adds new ones live.
  useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data } = await api.get<{
        items: AppNotification[];
        unreadCount: number;
      }>("/notifications");
      dispatch(setNotifications(data));
      return data;
    },
  });

  async function handleMarkAllRead() {
    await api.patch("/notifications/read-all");
    dispatch(markAllRead());
  }

  return (
    <div className="relative">
      <button
        ref={bellRef}
        aria-label="Notifications"
        onClick={() => setOpen(!open)}
        className="relative flex h-10 w-10 items-center justify-center rounded-md border bg-card hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Click anywhere outside to close */}
          <div
            className="fixed inset-0 z-30"
            onClick={() => {
              setOpen(false);
            }}
          />
          <div className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-lg border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="font-medium">Notifications</p>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-sm text-primary hover:underline"
                >
                  Mark all as read
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {items.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Nothing yet. Updates will show up here.
                </p>
              )}
              {items.map((item) => {
                const Icon = icons[item.type];
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex gap-3 border-b px-4 py-3 last:border-b-0",
                      !item.read && "bg-secondary/50",
                    )}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.message}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {timeAgo(item.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
