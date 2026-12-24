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

export function formatTime(tz: string, date: Date, cycle: HourCycle = "h23"): string {
  return dtf(cycle === "h12" ? "en-US" : "en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: cycle,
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
  /** Exact overlap inside this half-hour slot, when it covers only part
   *  of the slot (fractional offsets like Kathmandu UTC+5:45). The slot
   *  is only the drawing; the interval maths is exact to the minute. */
  exactStart: Date | null;
  exactEnd: Date | null;
  /** Fraction of the slot the exact overlap covers, 0 to 1. */
  fill: number;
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

/** One normalized call window. Every display (summary, strip list, share
 *  text, calendar) formats this same interval, never its own maths. */
export interface CallInterval {
  start: Date;
  end: Date;
}

/** One person's working day, for exact overlap maths. Hours are whole
 *  local hours; the zone offset may carry minutes (Kathmandu UTC+5:45),
 *  so windows are built as exact UTC instants, never sampled in blocks. */
export interface WorkPerson {
  tz: string;
  weekend: number[];
  workStart: number;
  workEnd: number;
  holidays?: ReadonlySet<string>;
  /** Off today (weekend/holiday default, or set by hand) — never counts. */
  off?: boolean;
  /** Hours were set by hand for today — count them even on a weekend. */
  ignoreWeekend?: boolean;
  /** Typical working day shape, ignoring weekend and holidays. */
  ignoreDaysOff?: boolean;
}

function clipInterval(
  start: Date,
  end: Date,
  clipStart: Date,
  clipEnd: Date,
): CallInterval | null {
  const s = Math.max(start.getTime(), clipStart.getTime());
  const e = Math.min(end.getTime(), clipEnd.getTime());
  return e > s ? { start: new Date(s), end: new Date(e) } : null;
}

/**
 * A person's exact work windows intersecting [clipStart, clipEnd).
 * Each local date gives one window at the exact local start and end
 * hour, skipped on their weekend or a holiday unless told otherwise.
 */
export function personWorkWindows(
  person: WorkPerson,
  clipStart: Date,
  clipEnd: Date,
): CallInterval[] {
  if (person.off || person.workEnd <= person.workStart) return [];
  const out: CallInterval[] = [];
  // Local dates that could touch the clip range, with slack both sides
  // for zones far ahead of or behind the clip's own zone.
  const first = zonedParts(
    person.tz,
    new Date(clipStart.getTime() - 2 * 86400000),
  );
  const spanDays =
    Math.ceil((clipEnd.getTime() - clipStart.getTime()) / 86400000) + 5;
  for (let i = 0; i < spanDays; i++) {
    const date = new Date(Date.UTC(first.year, first.month - 1, first.day + i));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    const weekday = date.getUTCDay();
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (!person.ignoreDaysOff) {
      if (!person.ignoreWeekend && person.weekend.includes(weekday)) continue;
      if (person.holidays?.has(dateStr)) continue;
    }
    const clipped = clipInterval(
      zonedTimeToUtc(person.tz, year, month, day, person.workStart),
      zonedTimeToUtc(person.tz, year, month, day, person.workEnd),
      clipStart,
      clipEnd,
    );
    if (clipped) out.push(clipped);
  }
  return out;
}

/**
 * Exact overlap of everyone's work windows inside [clipStart, clipEnd),
 * minute-accurate for fractional offsets. This is the one calculation;
 * half-hour strips only draw it.
 */
export function exactOverlapIntervals(
  people: WorkPerson[],
  clipStart: Date,
  clipEnd: Date,
): CallInterval[] {
  let current: CallInterval[] = [{ start: clipStart, end: clipEnd }];
  for (const person of people) {
    const windows = personWorkWindows(person, clipStart, clipEnd);
    const next: CallInterval[] = [];
    for (const a of current) {
      for (const b of windows) {
        const clipped = clipInterval(a.start, a.end, b.start, b.end);
        if (clipped) next.push(clipped);
      }
    }
    current = next.sort((x, y) => x.start.getTime() - y.start.getTime());
    if (current.length === 0) break;
  }
  // Merge touching pieces (a window split at a local midnight).
  const merged: CallInterval[] = [];
  for (const w of current) {
    const last = merged[merged.length - 1];
    if (last && w.start.getTime() <= last.end.getTime()) {
      if (w.end.getTime() > last.end.getTime()) last.end = w.end;
    } else {
      merged.push({ start: w.start, end: w.end });
    }
  }
  return merged;
}

function targetDayBounds(
  tz: string,
  year: number,
  month: number,
  day: number,
): { start: Date; end: Date } {
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return {
    start: zonedTimeToUtc(tz, year, month, day, 0),
    end: zonedTimeToUtc(
      tz,
      next.getUTCFullYear(),
      next.getUTCMonth() + 1,
      next.getUTCDate(),
      0,
    ),
  };
}

function pairPeople(
  targetTz: string,
  visitorTz: string,
  tWeekend: number[],
  vWeekend: number[],
  tStart: number,
  tEnd: number,
  vStart: number,
  vEnd: number,
  options: OverlapOptions,
): WorkPerson[] {
  return [
    {
      tz: targetTz,
      weekend: tWeekend,
      workStart: tStart,
      workEnd: tEnd,
      holidays: options.targetHolidays,
      ignoreDaysOff: options.ignoreDaysOff,
    },
    {
      tz: visitorTz,
      weekend: vWeekend,
      workStart: vStart,
      workEnd: vEnd,
      holidays: options.visitorHolidays,
      ignoreDaysOff: options.ignoreDaysOff,
    },
  ];
}

/** Exact overlap intervals inside one target-place local date. */
export function exactDayIntervals(
  targetTz: string,
  visitorTz: string,
  year: number,
  month: number,
  day: number,
  tWeekend: number[],
  vWeekend: number[],
  tStart: number,
  tEnd: number,
  vStart = 9,
  vEnd = 17,
  options: OverlapOptions = {},
): CallInterval[] {
  const bounds = targetDayBounds(targetTz, year, month, day);
  return exactOverlapIntervals(
    pairPeople(targetTz, visitorTz, tWeekend, vWeekend, tStart, tEnd, vStart, vEnd, options),
    bounds.start,
    bounds.end,
  );
}

/**
 * 48 half-hour slots of the target city's current local day, drawing the
 * exact overlap. A slot the overlap only partly covers (fractional
 * offsets) carries the exact segment and its fill fraction.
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
  const bounds = targetDayBounds(targetTz, tp.year, tp.month, tp.day);
  const people = pairPeople(
    targetTz, visitorTz, tWeekend, vWeekend, tStart, tEnd, vStart, vEnd, options,
  );
  const exact = exactOverlapIntervals(people, bounds.start, bounds.end);
  const sideWindows = people.map((p) =>
    personWorkWindows(p, bounds.start, bounds.end),
  );
  const slots: OverlapSlot[] = [];
  for (let i = 0; i < 48; i++) {
    const hour = Math.floor(i / 2);
    const minute = (i % 2) * 30;
    const utc = zonedTimeToUtc(targetTz, tp.year, tp.month, tp.day, hour, minute);
    const slotEnd = new Date(utc.getTime() + 30 * 60000);
    let segment: CallInterval | null = null;
    for (const w of exact) {
      segment = clipInterval(w.start, w.end, utc, slotEnd);
      if (segment) break;
    }
    const sideActive = sideWindows.map((windows) =>
      windows.some((w) => clipInterval(w.start, w.end, utc, slotEnd)),
    );
    slots.push({
      startUtc: utc,
      overlap: segment !== null,
      oneSide: segment === null && sideActive[0] !== sideActive[1],
      exactStart: segment?.start ?? null,
      exactEnd: segment?.end ?? null,
      fill: segment
        ? (segment.end.getTime() - segment.start.getTime()) / (30 * 60000)
        : 0,
    });
  }
  return slots;
}

/** Exact intervals behind a strip, merged across slot boundaries. */
export function stripIntervals(strip: OverlapSlot[]): CallInterval[] {
  const merged: CallInterval[] = [];
  for (const slot of strip) {
    if (!slot.exactStart || !slot.exactEnd) continue;
    const last = merged[merged.length - 1];
    if (last && slot.exactStart.getTime() <= last.end.getTime()) {
      if (slot.exactEnd.getTime() > last.end.getTime()) last.end = slot.exactEnd;
    } else {
      merged.push({ start: slot.exactStart, end: slot.exactEnd });
    }
  }
  return merged;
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
 * 14 days ahead, skipping weekends and holidays on both sides. Exact
 * interval maths, so fractional offsets end at the right minute.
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
  const tp = zonedParts(targetTz, now);
  const dayIntervals = (offset: number) => {
    const date = new Date(Date.UTC(tp.year, tp.month - 1, tp.day + offset));
    return exactDayIntervals(
      targetTz,
      visitorTz,
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
      tWeekend,
      vWeekend,
      tStart,
      tEnd,
      vStart,
      vEnd,
      options,
    );
  };
  const today = dayIntervals(0);
  const availableNow =
    today.find((w) => now >= w.start && now < w.end) ?? null;
  const pastToday = today.filter((w) => w.end <= now);
  let next: CallInterval | null =
    availableNow ?? today.find((w) => w.start > now) ?? null;
  for (let d = 1; d <= 14 && !next; d++) {
    next = dayIntervals(d).find((w) => w.end > now) ?? null;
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

/**
 * Day label for a window start, always with the explicit date, read in
 * the visitor's own zone: "today, Tuesday 22 December", "tomorrow,
 * Wednesday 23 December", or just "Friday 25 December" further out.
 * A bare "tomorrow" misleads when the two places are on different
 * calendar days, so the date is never left to guesswork.
 */
export function callDayLabel(tz: string, start: Date, now: Date): string {
  const startDay = dateStrInZone(tz, start);
  const today = dateStrInZone(tz, now);
  const np = zonedParts(tz, now);
  const nextDate = new Date(Date.UTC(np.year, np.month - 1, np.day + 1));
  const tomorrow = `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}-${String(nextDate.getUTCDate()).padStart(2, "0")}`;
  const sameYear =
    zonedParts(tz, start).year === zonedParts(tz, now).year;
  const explicit = dtf("en-GB", {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" as const }),
  }).format(start);
  if (startDay === today) return `today, ${explicit}`;
  if (startDay === tomorrow) return `tomorrow, ${explicit}`;
  return explicit;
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
