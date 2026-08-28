import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ---------- Money ---------- */

export function formatKes(cents: number): string {
  return `KSh ${Math.round(cents / 100).toLocaleString("en-KE")}`;
}

/* ---------- Phone (Kenyan MSISDN) ---------- */

/** Normalize Kenyan input to 2547XXXXXXXX / 2541XXXXXXXX, else null. */
export function normalizeKenyanPhone(input: string): string | null {
  let d = (input || "").replace(/\D/g, "");
  if (d.startsWith("254")) {
    // already normalized
  } else if (d.length === 10 && d.startsWith("0")) {
    d = "254" + d.slice(1);
  } else if (d.length === 9 && (d.startsWith("7") || d.startsWith("1"))) {
    d = "254" + d;
  }
  return /^254[17]\d{8}$/.test(d) ? d : null;
}

/** Masked display per spec §39: +254 7XX XXX 123 */
export function maskPhone(phone?: string | null): string {
  if (!phone) return "";
  const d = phone.replace(/\D/g, "");
  const local = d.startsWith("254") ? d.slice(3) : d;
  if (local.length < 9) return "+254 XXX XXX XXX";
  return `+254 ${local.slice(0, 1)}XX XXX ${local.slice(-3)}`;
}

/* ---------- Dates (Africa/Nairobi aware) ---------- */

const TZ = "Africa/Nairobi";

export function dateLabel(d: Date | string, tz = TZ): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: tz,
  }).format(new Date(d));
}

export function timeLabel(d: Date | string, tz = TZ): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: tz,
  }).format(new Date(d));
}

/** YYYY-MM-DD in given timezone */
export function dayKey(d: Date | string, tz = TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(
    new Date(d)
  );
}

export function greeting(d = new Date(), tz = TZ): string {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: tz,
    }).format(d)
  );
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/* ---------- Numbers ---------- */

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round(x: number, dp = 2): number {
  const f = Math.pow(10, dp);
  return Math.round(x * f) / f;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
