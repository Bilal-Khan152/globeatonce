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

/** YYYY-MM-DD for an instant in a zone. */
export function dateStrInZone(tz: string, date: Date): string {
  const p = zonedParts(tz, date);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export interface OverlapOptions {
  /** Holiday dates (YYYY-MM-DD) on each side. A slot on a holiday on
   *  either side is never an overlap, so summary, strip, share text and
   *  calendar all agree. Unknown holiday data passes no set and the UI
   *  says the check is still running instead of guessing. */
  targetHolidays?: ReadonlySet<string>;
  visitorHolidays?: ReadonlySet<string>;
  /** Typical working day shape, ignoring weekend and holidays. Used only
   *  to explain what overlap would look like on a working day. */
  ignoreDaysOff?: boolean;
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
  options: OverlapOptions = {},
): OverlapSlot[] {
  const tp = zonedParts(targetTz, now);
  const slots: OverlapSlot[] = [];
  for (let i = 0; i < 48; i++) {
    const hour = Math.floor(i / 2);
    const minute = (i % 2) * 30;
    const utc = zonedTimeToUtc(targetTz, tp.year, tp.month, tp.day, hour, minute);
    const t = zonedParts(targetTz, utc);
    const v = zonedParts(visitorTz, utc);
    const tOff =
      !options.ignoreDaysOff &&
      (tWeekend.includes(t.weekday) ||
        (options.targetHolidays?.has(dateStrInZone(targetTz, utc)) ?? false));
    const vOff =
      !options.ignoreDaysOff &&
      (vWeekend.includes(v.weekday) ||
        (options.visitorHolidays?.has(dateStrInZone(visitorTz, utc)) ?? false));
    const tOk = !tOff && t.hour >= tStart && t.hour < tEnd;
    const vOk = !vOff && v.hour >= vStart && v.hour < vEnd;
    slots.push({ startUtc: utc, overlap: tOk && vOk, oneSide: tOk !== vOk });
  }
  return slots;
}

/** One normalized call window. Every display (summary, strip list, share
 *  text, calendar) formats this same interval, never its own maths. */
export interface CallInterval {
  start: Date;
  end: Date;
}

/** Contiguous overlap slots as merged intervals. */
export function stripIntervals(strip: OverlapSlot[]): CallInterval[] {
  const out: CallInterval[] = [];
  let start: number | null = null;
  for (let i = 0; i <= strip.length; i++) {
    const on = i < strip.length && strip[i].overlap;
    if (on && start === null) start = i;
    if (!on && start !== null) {
      out.push({
        start: strip[start].startUtc,
        end: new Date(strip[i - 1].startUtc.getTime() + 30 * 60000),
      });
      start = null;
    }
  }
  return out;
}

export interface CallWindowSearch {
  /** Overlap intervals in the target place's current local day. */
  today: CallInterval[];
  /** Window open right now, if any. */
  availableNow: CallInterval | null;
  /** First window that has not ended yet (the open one, or the next). */
  next: CallInterval | null;
  /** Today's windows that already ended. Shown as past, never as the
   *  main recommendation. */
  pastToday: CallInterval[];
}

/**
 * Find the next useful call window: today first, then day by day up to
 * 14 days ahead, skipping weekends and holidays on both sides. The same
 * strip maths as the day view, so the answer cannot disagree with it.
 */
export function findCallWindows(
  targetTz: string,
  visitorTz: string,
  now: Date,
  tWeekend: number[],
  vWeekend: number[],
  tStart: number,
  tEnd: number,
  vStart = 9,
  vEnd = 17,
  options: OverlapOptions = {},
): CallWindowSearch {
  const today = stripIntervals(
    overlapStrip(targetTz, visitorTz, now, tWeekend, vWeekend, tStart, tEnd, vStart, vEnd, options),
  );
  const availableNow =
    today.find((w) => now >= w.start && now < w.end) ?? null;
  const pastToday = today.filter((w) => w.end <= now);
  let next: CallInterval | null =
    availableNow ?? today.find((w) => w.start > now) ?? null;
  for (let d = 1; d <= 14 && !next; d++) {
    const anchor = new Date(now.getTime() + d * 86400000);
    const intervals = stripIntervals(
      overlapStrip(targetTz, visitorTz, anchor, tWeekend, vWeekend, tStart, tEnd, vStart, vEnd, options),
    );
    next = intervals.find((w) => w.end > now) ?? null;
  }
  return { today, availableNow, next, pastToday };
}

/** Clock without seconds, in one zone. */
export function formatHMInZone(
  tz: string,
  date: Date,
  cycle: HourCycle = "h23",
): string {
  return dtf(cycle === "h12" ? "en-US" : "en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: cycle,
  }).format(date);
}

/**
 * One interval in both local times, each side labelled with its place.
 * This is the only way call windows are written, so a start in one zone
 * can never be paired with an end in the other.
 */
export function formatCallInterval(
  interval: CallInterval,
  aTz: string,
  aLabel: string,
  bTz: string,
  bLabel: string,
  cycle: HourCycle = "h23",
): string {
  const side = (tz: string, label: string) =>
    `${formatHMInZone(tz, interval.start, cycle)} to ${formatHMInZone(tz, interval.end, cycle)} ${label}`;
  return `${side(aTz, aLabel)} · ${side(bTz, bLabel)}`;
}

/** "today", "tomorrow", or a weekday date, for a window start in a zone. */
export function callDayLabel(tz: string, start: Date, now: Date): string {
  const startDay = dateStrInZone(tz, start);
  const today = dateStrInZone(tz, now);
  if (startDay === today) return "today";
  const tomorrow = dateStrInZone(tz, new Date(now.getTime() + 86400000));
  if (startDay === tomorrow) return "tomorrow";
  return dtf("en-GB", {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(start);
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
