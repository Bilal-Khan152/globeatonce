// All time maths runs in the browser on top of the IANA time zone database,
// which every browser already ships and exposes through Intl. No backend.

import type { HourCycle } from "./store";

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday
}


// Intl.DateTimeFormat construction is the expensive part of formatting;
// the page formats clocks every second (and 48 strip titles per render),
// so formatters are cached per locale+options instead of rebuilt.
const dtfCache = new Map<string, Intl.DateTimeFormat>();
function dtf(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let f = dtfCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options);
    dtfCache.set(key, f);
  }
  return f;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

export function zonedParts(tz: string, date: Date): ZonedParts {
  const fmt = dtf("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) map[p.type] = p.value;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: WEEKDAY_INDEX[map.weekday] ?? 0,
  };
}

/** UTC offset of a zone at an instant, in minutes (e.g. Karachi = 300). */
export function offsetMinutes(tz: string, date: Date): number {
  const p = zonedParts(tz, date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

export function formatOffset(mins: number): string {
  const sign = mins < 0 ? "-" : "+";
  const abs = Math.abs(mins);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
}

/** Signed gap in hours from the visitor's zone to the target zone. */
export function gapHours(targetTz: string, visitorTz: string, date: Date): number {
  return (offsetMinutes(targetTz, date) - offsetMinutes(visitorTz, date)) / 60;
}

export function formatGap(gap: number): string {
  if (gap === 0) return "same time as you";
  const totalMinutes = Math.round(Math.abs(gap) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const txt = h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
  return gap > 0 ? `${txt} ahead of you` : `${txt} behind you`;
}

export function formatClock(tz: string, date: Date, cycle: HourCycle = "h23"): string {
  if (cycle === "h12") {
    return dtf("en-US", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h12",
    }).format(date);
  }
  return dtf("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatDateLine(tz: string, date: Date): string {
  return dtf("en-GB", {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShort(tz: string, date: Date, cycle: HourCycle = "h23"): string {
  if (cycle === "h12") {
    return dtf("en-US", {
      timeZone: tz,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h12",
    }).format(date);
  }
  return dtf("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export type Status = "Working" | "Off work" | "Likely asleep" | "Weekend";

export function statusNow(
  tz: string,
  date: Date,
  weekend: number[],
  workStart: number,
  workEnd: number,
): Status {
  const p = zonedParts(tz, date);
  if (weekend.includes(p.weekday)) return "Weekend";
  if (p.hour >= workStart && p.hour < workEnd) return "Working";
  if (p.hour >= 23 || p.hour < 7) return "Likely asleep";
  return "Off work";
}

export interface ClockChange {
  date: Date;
  beforeOffset: number;
  afterOffset: number;
}

/** Scan the next 12 months day by day and find the first UTC offset change. */
export function nextClockChange(tz: string, from: Date): ClockChange | null {
  const base = offsetMinutes(tz, from);
  const stepMs = 24 * 3600 * 1000;
  for (let i = 1; i <= 370; i++) {
    const probe = new Date(from.getTime() + i * stepMs);
    const off = offsetMinutes(tz, probe);
    if (off !== base) {
      return {
        date: new Date(probe.getTime() - stepMs / 2),
        beforeOffset: base,
        afterOffset: off,
      };
    }
  }
  return null;
}

/** UTC instant for a wall-clock time in a zone (one refinement pass). */
export function zonedTimeToUtc(
  tz: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
): Date {
  let guess = Date.UTC(year, month - 1, day, hour, minute);
  for (let i = 0; i < 2; i++) {
    const off = offsetMinutes(tz, new Date(guess));
    guess = Date.UTC(year, month - 1, day, hour, minute) - off * 60000;
  }
  return new Date(guess);
}

export interface OverlapSlot {
  startUtc: Date;
  overlap: boolean;
  /** exactly one side inside working hours (mockup legend shading) */
  oneSide: boolean;
}

/**
 * 48 half-hour slots of the target city's current local day, marking where
 * 9-to-5 style work hours overlap in both places.
 */
export function overlapStrip(
  targetTz: string,
  visitorTz: string,
  now: Date,
  tWeekend: number[],
  vWeekend: number[],
  tStart: number,
  tEnd: number,
  vStart = 9,
  vEnd = 17,
): OverlapSlot[] {
  const tp = zonedParts(targetTz, now);
  const slots: OverlapSlot[] = [];
  for (let i = 0; i < 48; i++) {
    const hour = Math.floor(i / 2);
    const minute = (i % 2) * 30;
    const utc = zonedTimeToUtc(targetTz, tp.year, tp.month, tp.day, hour, minute);
    const t = zonedParts(targetTz, utc);
    const v = zonedParts(visitorTz, utc);
    const tOk =
      !tWeekend.includes(t.weekday) && t.hour >= tStart && t.hour < tEnd;
    const vOk =
      !vWeekend.includes(v.weekday) && v.hour >= vStart && v.hour < vEnd;
    slots.push({ startUtc: utc, overlap: tOk && vOk, oneSide: tOk !== vOk });
  }
  return slots;
}

export function hourLabel(h: number, cycle: HourCycle = "h23"): string {
  if (cycle === "h12") {
    const hh = ((h % 24) + 24) % 24;
    const suffix = hh < 12 ? "AM" : "PM";
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12} ${suffix}`;
  }
  return `${String(h).padStart(2, "0")}:00`;
}
