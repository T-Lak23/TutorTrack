import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names and removes clashes, e.g. cn("p-2", "p-4") -> "p-4"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Today's date in the user's own timezone, as "2026-12-21"
export function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// "2026-12-21" -> "21 Dec 2026"
export function formatDate(dateString: string) {
  const date = new Date(dateString.slice(0, 10) + "T00:00:00");
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

// Is this batch running today?
export function runsToday(days: string[]) {
  return days.includes(DAY_CODES[new Date().getDay()]);
}

// Get the error text from an API error
export function errorMessage(error: unknown) {
  const anyError = error as { response?: { data?: { message?: string } } };
  return anyError?.response?.data?.message || "Something went wrong. Please try again.";
}
