import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const APP_TIMEZONE = "Asia/Jakarta";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatNumberID(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("id-ID").format(safe);
}

export function formatDateID(date: string | Date, timeZone: string = APP_TIMEZONE): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(d);
}

export function formatDateTimeID(date: string | Date, timeZone: string = APP_TIMEZONE): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(d);
  const tzLabel =
    timeZone === "Asia/Makassar" ? "WITA" : timeZone === "Asia/Jayapura" ? "WIT" : "WIB";
  return `${formatted.replace(".", ":")} ${tzLabel}`;
}

export function toISODateString(
  date: Date = new Date(),
  timeZone: string = APP_TIMEZONE
): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(date);
}

/**
 * Returns UTC offset string for supported Indonesian business timezones.
 * Prevents 00:00–06:59 WIB/WITA/WIT sales from falling into the wrong day.
 */
export function getTimezoneOffsetString(timeZone: string = APP_TIMEZONE): string {
  if (timeZone === "Asia/Makassar") return "+08:00";
  if (timeZone === "Asia/Jayapura") return "+09:00";
  return "+07:00";
}

export function getTimezoneDayRangeIso(
  fromDate: string,
  toDate: string,
  timeZone: string = APP_TIMEZONE
): { startIso: string; endIso: string } {
  const offset = getTimezoneOffsetString(timeZone);
  return {
    startIso: new Date(`${fromDate}T00:00:00.000${offset}`).toISOString(),
    endIso: new Date(`${toDate}T23:59:59.999${offset}`).toISOString(),
  };
}
