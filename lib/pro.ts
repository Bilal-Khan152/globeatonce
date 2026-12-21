// The six "Pro" features' shared logic — built and usable, no lock.
// Pure functions where possible so they can be checked against known truth.

import { COUNTRIES, findCountry } from "./data";
import { HOLIDAYS_BACKUP } from "./holidays-backup";
import { TZ_TO_COUNTRY } from "./tz-country";
import {
  CallInterval,
  ClockChange,
  exactOverlapIntervals,
  nextClockChange,
  offsetMinutes,
  personWorkWindows,
  zonedParts,
  zonedTimeToUtc,
} from "./time";

// ---------------------------------------------------------------- saved ---

export interface SavedPlace {
  id: string;
  label: string;
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
  workStart: number;
  workEnd: number;
}

export const SAVED_KEY = "globeatonce:savedPlaces";
export const SAVED_EVENT = "globeatonce:saved-changed";

export function savedId(p: {
  countryCode: string;
  cityName: string;
  label: string;
}): string {
  return `${p.countryCode}|${p.cityName}|${p.label.trim().toLowerCase()}`;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSaved(storage?: StorageLike): SavedPlace[] {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return [];
  try {
    const raw = store.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is SavedPlace =>
        p &&
        typeof p.countryCode === "string" &&
        typeof p.cityName === "string" &&
        typeof p.tz === "string",
    );
  } catch {
    return [];
  }
}

export function persistSaved(list: SavedPlace[], storage?: StorageLike): void {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(SAVED_KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable — the list still works for this session.
  }
  if (typeof window !== "undefined" && !storage) {
    window.dispatchEvent(new Event(SAVED_EVENT));
  }
}

/** Add a place; saving the same country+city+label twice keeps one copy. */
export function addSaved(
  list: SavedPlace[],
  place: Omit<SavedPlace, "id">,
): SavedPlace[] {
  const id = savedId(place);
  if (list.some((p) => p.id === id)) return list;
  return [...list, { ...place, id }];
}

export function removeSaved(list: SavedPlace[], id: string): SavedPlace[] {
  return list.filter((p) => p.id !== id);
}

export function isSaved(
  list: SavedPlace[],
  place: { countryCode: string; cityName: string; label: string },
): boolean {
  return list.some((p) => p.id === savedId(place));
}


// ---------------------------------------------------------- recent places ---

export interface RecentPlace {
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
  workStart: number;
  workEnd: number;
}

export const RECENT_KEY = "globeatonce:recentPlaces";

/** Places checked lately, newest first, kept only in this browser. */
export function loadRecent(storage?: StorageLike): RecentPlace[] {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return [];
  try {
    const raw = store.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is RecentPlace =>
        p &&
        typeof p.countryCode === "string" &&
        typeof p.cityName === "string" &&
        typeof p.tz === "string",
    );
  } catch {
    return [];
  }
}

export function persistRecent(
  places: RecentPlace[],
  storage?: StorageLike,
): RecentPlace[] {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  const seen = new Set<string>();
  const next = [...places, ...loadRecent(storage)]
    .filter((p) => {
      const key = `${p.countryCode}|${p.cityName}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
  try {
    store?.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable — recents just do not persist.
  }
  return next;
}

// ------------------------------------------------------------ your place ---

/** The visitor's own side of the comparison. */
export interface YourPlace {
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
}

export const YOUR_PLACE_KEY = "globeatonce:yourPlace";

/** Validate a country+city pair against the real data. */
export function makeYourPlace(
  countryCode: string,
  cityName: string,
): YourPlace | null {
  const country = findCountry(countryCode.toUpperCase());
  if (!country) return null;
  const city = country.cities.find(
    (x) => x.name.toLowerCase() === cityName.toLowerCase(),
  );
  if (!city) return null;
  return {
    countryCode: country.code,
    countryName: country.name,
    cityName: city.name,
    tz: city.tz,
  };
}

/**
 * Default your-place from the browser zone: zone -> country, then the
 * zone's own city if the country lists it, else the first listed city
 * sharing the zone, else the country's first city. Null when the zone
 * is unmapped (e.g. Etc/UTC) — the app then keeps browser-zone behavior.
 */
export function deriveBrowserYourPlace(browserTz: string): YourPlace | null {
  const code = TZ_TO_COUNTRY[browserTz];
  if (!code) return null;
  const country = findCountry(code);
  if (!country || country.cities.length === 0) return null;
  const zoneCity = browserTz.split("/").pop()?.replace(/_/g, " ") ?? "";
  const city =
    country.cities.find(
      (x) => x.name.toLowerCase() === zoneCity.toLowerCase() && x.tz === browserTz,
    ) ??
    country.cities.find(
      (x) => x.name.toLowerCase() === zoneCity.toLowerCase(),
    ) ??
    country.cities.find((x) => x.tz === browserTz) ??
    country.cities[0];
  return {
    countryCode: country.code,
    countryName: country.name,
    cityName: city.name,
    tz: city.tz,
  };
}

export function loadManualYourPlace(storage?: StorageLike): YourPlace | null {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return null;
  try {
    const raw = store.getItem(YOUR_PLACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.countryCode !== "string" ||
      typeof parsed.cityName !== "string"
    )
      return null;
    return makeYourPlace(parsed.countryCode, parsed.cityName);
  } catch {
    return null;
  }
}

export function persistManualYourPlace(
  place: YourPlace | null,
  storage?: StorageLike & { removeItem?: (key: string) => void },
): void {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return;
  try {
    if (place) {
      store.setItem(
        YOUR_PLACE_KEY,
        JSON.stringify({ countryCode: place.countryCode, cityName: place.cityName }),
      );
    } else if (store.removeItem) {
      store.removeItem(YOUR_PLACE_KEY);
    }
  } catch {
    // Storage unavailable — the choice still applies for this session.
  }
}

export function sameYourPlace(
  a: YourPlace | null | undefined,
  b: YourPlace | null | undefined,
): boolean {
  if (!a || !b) return false;
  return a.countryCode === b.countryCode && a.cityName === b.cityName;
}

// -------------------------------------------------------------- holidays ---

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
  localName?: string;
  /** False when the holiday applies in one part of the country only. */
  global?: boolean;
  counties?: string[] | null;
}

/**
 * Local holiday names where the shared name misleads. In the United
 * Kingdom, 26 December is Boxing Day, not St. Stephen's Day; when it
 * falls on a weekend the Monday or Tuesday after is the substitute day.
 * Same for Christmas Day. Nothing else is renamed or invented.
 */
export function normalizeHoliday(countryCode: string, h: Holiday): Holiday {
  if (countryCode !== "GB") return h;
  const day = Number(h.date.slice(8, 10));
  if (h.name === "St. Stephen's Day" || h.name === "Boxing Day") {
    return {
      ...h,
      name: day === 26 ? "Boxing Day" : "Boxing Day (substitute day)",
    };
  }
  if (h.name === "Christmas Day" && day !== 25) {
    return { ...h, name: "Christmas Day (substitute day)" };
  }
  return h;
}

export interface HolidayResult {
  holidays: Holiday[];
  source: "nager" | "google";
  /** Years the data actually covers — outside these, say so, never guess. */
  coveredYears: number[];
  error: boolean;
}

/**
 * Holidays for a country: Nager.Date (previous + current + next year
 * merged, so a place whose local year differs from the viewer's is still
 * covered) for most, the embedded Google-calendar backup for the 10
 * countries Nager leaves empty. The full merged set stays available for
 * future-date and group-call checks; display lists filter it through
 * displayHolidays below.
 */
export async function fetchHolidays(
  countryCode: string,
): Promise<HolidayResult> {
  const backup = HOLIDAYS_BACKUP[countryCode];
  if (backup && backup.length > 0) {
    const holidays = [...backup]
      .map((h) => normalizeHoliday(countryCode, h))
      .sort((a, b) => a.date.localeCompare(b.date));
    return {
      holidays,
      source: "google",
      coveredYears: [...new Set(holidays.map((h) => Number(h.date.slice(0, 4))))],
      error: false,
    };
  }
  const year = new Date().getFullYear();
  const years = [year - 1, year, year + 1];
  const lists = await Promise.all(
    years.map(async (y) => {
      try {
        const r = await fetch(
          `https://date.nager.at/api/v3/PublicHolidays/${y}/${countryCode}`,
          { signal: AbortSignal.timeout(8000) },
        );
        if (!r.ok) return null;
        const data = await r.json();
        return Array.isArray(data) ? (data as Holiday[]) : null;
      } catch {
        return null;
      }
    }),
  );
  const byKey = new Map<string, Holiday>();
  const coveredYears: number[] = [];
  lists.forEach((list, i) => {
    if (!list) return;
    coveredYears.push(years[i]);
    for (const raw of list) {
      const h = normalizeHoliday(countryCode, raw);
      byKey.set(`${h.date}|${h.name}`, h);
    }
  });
  return {
    holidays: [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date)),
    source: "nager",
    coveredYears,
    error: coveredYears.length === 0,
  };
}

/**
 * Display rule for holiday lists (Bilal, 2026-12-20): show only the
 * remaining holidays of the current year; if none remain, show the
 * complete holidays of next year instead. `todayStr` is today in the
 * place's own time zone (YYYY-MM-DD); a holiday today counts as
 * remaining. Display only — the underlying data keeps every year for
 * future-date and group-call checks. No data for either year (e.g. a
 * backup country whose next year is not published yet) returns an
 * empty list, never invented dates.
 */
export function displayHolidays(
  holidays: Holiday[],
  todayStr: string,
): Holiday[] {
  const year = todayStr.slice(0, 4);
  const remaining = holidays.filter(
    (h) => h.date >= todayStr && h.date.startsWith(`${year}-`),
  );
  if (remaining.length > 0) return remaining;
  const nextYear = String(Number(year) + 1);
  return holidays.filter((h) => h.date.startsWith(`${nextYear}-`));
}

// ------------------------------------------------------------ share link ---

export interface SharePlace {
  /** Sender's your-place, when the link carries one (session-only). */
  yourPlace?: YourPlace;
  label: string;
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
  workStart: number;
  workEnd: number;
}

export function buildShareSearch(
  place: {
    countryCode: string;
    cityName: string;
    label: string;
  },
  /** Included only when the sender's your-place is a manual/session choice
   *  that differs from their browser default — caller decides. */
  yourPlace?: YourPlace | null,
): string {
  const params = new URLSearchParams({
    c: place.countryCode,
    city: place.cityName,
  });
  if (place.label.trim()) params.set("label", place.label.trim());
  if (yourPlace) {
    params.set("yc", yourPlace.countryCode);
    params.set("ycity", yourPlace.cityName);
  }
  return `?${params.toString()}`;
}

/** Parse a share link back into a place, validated against the real data. */
export function parseShareSearch(search: string): SharePlace | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const code = params.get("c");
  const cityName = params.get("city");
  if (!code || !cityName) return null;
  const country = findCountry(code.toUpperCase());
  if (!country) return null;
  const city = country.cities.find(
    (x) => x.name.toLowerCase() === cityName.toLowerCase(),
  );
  if (!city) return null;
  const yc = params.get("yc");
  const ycity = params.get("ycity");
  const yourPlace =
    yc && ycity ? (makeYourPlace(yc, ycity) ?? undefined) : undefined;
  return {
    yourPlace,
    label: (params.get("label") ?? "").slice(0, 80),
    countryCode: country.code,
    countryName: country.name,
    cityName: city.name,
    tz: city.tz,
    workStart: country.workStart,
    workEnd: country.workEnd,
  };
}

/** Multi-place comparison link: one `p=CODE|City|Label` per place. */
export function buildMultiShareSearch(
  places: { countryCode: string; cityName: string; label: string }[],
  yourPlace?: YourPlace | null,
): string {
  const params = new URLSearchParams();
  for (const p of places.slice(0, 6)) {
    params.append(
      "p",
      [p.countryCode, p.cityName, p.label.trim()].join("|"),
    );
  }
  if (yourPlace) {
    params.set("yc", yourPlace.countryCode);
    params.set("ycity", yourPlace.cityName);
  }
  return `?${params.toString()}`;
}

export interface MultiShare {
  places: SharePlace[];
  yourPlace?: YourPlace;
}

/** The screen state the address bar should mirror. */
export interface AppUrlState {
  phase: string;
  returnTo: string;
  comparison: { countryCode: string; cityName: string; label: string }[];
  countryCode: string;
  cityName: string;
  label: string;
}

/**
 * Search string for the active screen, so a refresh lands back on the
 * same place instead of the one an old link carried. Entry has no
 * params. Results carry the one place, comparison carries every place,
 * and Saved places keeps the screen it was opened from. The same
 * builders as the copy-link buttons, so the URL is always a valid
 * share link for what is on screen.
 */
export function appSearchForState(
  state: AppUrlState,
  carryYourPlace?: YourPlace | null,
): string {
  const single = () =>
    state.countryCode && state.cityName
      ? buildShareSearch(state, carryYourPlace)
      : "";
  const multi = () =>
    state.comparison.length > 1
      ? buildMultiShareSearch(state.comparison, carryYourPlace)
      : single();
  switch (state.phase) {
    case "results":
      return single();
    case "compare":
      return multi();
    case "loading":
      return state.comparison.length > 1 ? multi() : single();
    case "saved":
      if (state.returnTo === "compare") return multi();
      if (state.returnTo === "results") return single();
      return "";
    default:
      return "";
  }
}

/** Parse a multi-place link; needs at least 2 valid places. */
export function parseMultiShareSearch(search: string): MultiShare | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const raw = params.getAll("p");
  if (raw.length < 2) return null;
  const places: SharePlace[] = [];
  for (const entry of raw.slice(0, 6)) {
    const [code, cityName, ...labelParts] = entry.split("|");
    if (!code || !cityName) continue;
    const country = findCountry(code.toUpperCase());
    const city = country?.cities.find(
      (x) => x.name.toLowerCase() === cityName.toLowerCase(),
    );
    if (!country || !city) continue;
    places.push({
      label: labelParts.join("|").slice(0, 80),
      countryCode: country.code,
      countryName: country.name,
      cityName: city.name,
      tz: city.tz,
      workStart: country.workStart,
      workEnd: country.workEnd,
    });
  }
  if (places.length < 2) return null;
  const yc = params.get("yc");
  const ycity = params.get("ycity");
  const yourPlace =
    yc && ycity ? (makeYourPlace(yc, ycity) ?? undefined) : undefined;
  return { places, yourPlace };
}

// ---------------------------------------------------------- future date ---

export interface FutureCheck {
  dateStr: string; // YYYY-MM-DD in the place
  weekday: number; // 0 = Sunday
  isWeekend: boolean;
  /** Offset/gap at midday in the place on that date — clock changes included. */
  offsetMins: number;
  gapHrs: number;
  holiday: Holiday | null;
  /** False when holiday data does not cover that year — say so honestly. */
  holidayKnown: boolean;
  /** Clock changes in the place between now and the end of that date. */
  changes: ClockChange[];
}

/** nextClockChange lands within half a day; binary-search the exact minute. */
export function refineClockChange(tz: string, change: ClockChange): ClockChange {
  let lo = change.date.getTime() - 24 * 3600 * 1000;
  let hi = change.date.getTime() + 24 * 3600 * 1000;
  while (hi - lo > 60000) {
    const mid = Math.floor((lo + hi) / 2);
    if (offsetMinutes(tz, new Date(mid)) === change.beforeOffset) lo = mid;
    else hi = mid;
  }
  // The change is in (lo, hi], under a minute wide, and lands on a minute.
  let exact = Math.floor(hi / 60000) * 60000;
  if (exact <= lo) exact += 60000;
  return { ...change, date: new Date(exact) };
}

export function clockChangesBetween(
  tz: string,
  from: Date,
  until: Date,
): ClockChange[] {
  const changes: ClockChange[] = [];
  let cursor = from;
  for (let i = 0; i < 8; i++) {
    const found = nextClockChange(tz, cursor);
    if (!found) break;
    const change = refineClockChange(tz, found);
    if (change.date.getTime() > until.getTime()) break;
    changes.push(change);
    cursor = new Date(change.date.getTime() + 24 * 3600 * 1000);
  }
  return changes;
}

export function futureCheck(
  tz: string,
  visitorTz: string,
  dateStr: string,
  weekend: number[],
  holidayResult: HolidayResult | null,
  now: Date,
): FutureCheck {
  const [y, m, d] = dateStr.split("-").map(Number);
  const middayUtc = zonedTimeToUtc(tz, y, m, d, 12, 0);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const offsetMins = offsetMinutes(tz, middayUtc);
  const gapHrs = (offsetMins - offsetMinutes(visitorTz, middayUtc)) / 60;
  const holidayKnown = !!holidayResult && holidayResult.coveredYears.includes(y);
  const holiday = holidayKnown
    ? (holidayResult!.holidays.find((h) => h.date === dateStr) ?? null)
    : null;
  const endOfDayUtc = zonedTimeToUtc(tz, y, m, d, 23, 59);
  return {
    dateStr,
    weekday,
    isWeekend: weekend.includes(weekday),
    offsetMins,
    gapHrs,
    holiday,
    holidayKnown,
    changes:
      endOfDayUtc.getTime() > now.getTime()
        ? clockChangesBetween(tz, now, endOfDayUtc)
        : [],
  };
}

// ------------------------------------------------------ group call time ---

export interface OverlapPerson {
  name: string;
  tz: string;
  weekend: number[];
  workStart: number;
  workEnd: number;
  /** Off today (weekend/holiday default, or set by hand) — never counts. */
  off?: boolean;
  /** Hours were set by hand for today — count them even on a weekend. */
  ignoreWeekend?: boolean;
}

export interface MultiSlot {
  startUtc: Date;
  /** Per person: in work hours at this half hour's start? Visitor is 0. */
  ok: boolean[];
  /** Exact overlap covers some of this slot. */
  all: boolean;
  /** Exact overlap inside this slot, when it covers only part of it
   *  (fractional offsets like Kathmandu UTC+5:45). */
  exactStart: Date | null;
  exactEnd: Date | null;
  /** Fraction of the slot the exact overlap covers, 0 to 1. */
  fill: number;
  /** Per person exact work segment inside this slot, visitor first. */
  okSegments: (CallInterval | null)[];
}

function visitorDayBounds(
  visitorTz: string,
  now: Date,
): { start: Date; end: Date } {
  const vp = zonedParts(visitorTz, now);
  const next = new Date(Date.UTC(vp.year, vp.month - 1, vp.day + 1));
  return {
    start: zonedTimeToUtc(visitorTz, vp.year, vp.month, vp.day, 0),
    end: zonedTimeToUtc(
      visitorTz,
      next.getUTCFullYear(),
      next.getUTCMonth() + 1,
      next.getUTCDate(),
      0,
    ),
  };
}

/**
 * Exact group overlap inside the visitor's current local day,
 * minute-accurate: Lahore + London + Kathmandu (UTC+5:45) ends at
 * 16:15 Lahore time, when Kathmandu's day ends, not a rounded 16:30.
 */
export function groupOverlapRanges(
  visitor: OverlapPerson,
  people: OverlapPerson[],
  now: Date,
): CallInterval[] {
  const bounds = visitorDayBounds(visitor.tz, now);
  return exactOverlapIntervals([visitor, ...people], bounds.start, bounds.end);
}

/**
 * 48 half-hour slots of the visitor's current local day, drawing the
 * exact group overlap. The slots are only the picture; the ranges come
 * from exact interval maths, so a fractional offset ends mid-slot.
 */
export function multiOverlapStrip(
  visitor: OverlapPerson,
  people: OverlapPerson[],
  now: Date,
): MultiSlot[] {
  const everyone = [visitor, ...people];
  const bounds = visitorDayBounds(visitor.tz, now);
  const exact = exactOverlapIntervals(everyone, bounds.start, bounds.end);
  const sideWindows = everyone.map((p) =>
    personWorkWindows(p, bounds.start, bounds.end),
  );
  const segmentIn = (
    windows: CallInterval[],
    start: Date,
    end: Date,
  ): CallInterval | null => {
    for (const w of windows) {
      const s = Math.max(w.start.getTime(), start.getTime());
      const e = Math.min(w.end.getTime(), end.getTime());
      if (e > s) return { start: new Date(s), end: new Date(e) };
    }
    return null;
  };
  const vp = zonedParts(visitor.tz, now);
  const slots: MultiSlot[] = [];
  for (let i = 0; i < 48; i++) {
    const hour = Math.floor(i / 2);
    const minute = (i % 2) * 30;
    const utc = zonedTimeToUtc(visitor.tz, vp.year, vp.month, vp.day, hour, minute);
    const slotEnd = new Date(utc.getTime() + 30 * 60000);
    const segment = segmentIn(exact, utc, slotEnd);
    const okSegments = sideWindows.map((windows) =>
      segmentIn(windows, utc, slotEnd),
    );
    slots.push({
      startUtc: utc,
      ok: sideWindows.map((windows) =>
        windows.some((w) => utc >= w.start && utc < w.end),
      ),
      all: segment !== null,
      exactStart: segment?.start ?? null,
      exactEnd: segment?.end ?? null,
      fill: segment
        ? (segment.end.getTime() - segment.start.getTime()) / (30 * 60000)
        : 0,
      okSegments,
    });
  }
  return slots;
}

/** Exact ranges behind a group strip, merged across slot boundaries. */
export function overlapRangesUtc(
  strip: MultiSlot[],
): { start: Date; end: Date }[] {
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

export interface PersonWindow {
  name: string;
  /** Work windows in visitor-day minutes; endMin may pass 1440 when the
   *  window wraps past the visitor's midnight. Empty = not working today. */
  ranges: { startMin: number; endMin: number }[];
}

export interface OverlapExplanation {
  windows: PersonWindow[];
  /** Half hour where the most people are working, and who is missing. */
  closest: { startMin: number; missing: string[] } | null;
}

/**
 * Why a strip has no filled slot, in visitor-day minutes: each person's
 * work window in visitor time, plus the closest half hour and who is out
 * there — so the UI can name the blocker instead of a dead end.
 */
export function explainOverlap(
  strip: MultiSlot[],
  names: string[],
): OverlapExplanation {
  const dayStart = strip[0]?.startUtc.getTime() ?? 0;
  const windows: PersonWindow[] = names.map((name, person) => {
    // Exact minutes from each slot's work segment, so a fractional
    // offset reads as 9:15 to 16:15, never rounded to the half hour.
    const ranges: { startMin: number; endMin: number }[] = [];
    for (const slot of strip) {
      const segment = slot.okSegments[person];
      if (!segment) continue;
      const startMin = Math.round((segment.start.getTime() - dayStart) / 60000);
      const endMin = Math.round((segment.end.getTime() - dayStart) / 60000);
      const last = ranges[ranges.length - 1];
      if (last && startMin <= last.endMin) {
        last.endMin = Math.max(last.endMin, endMin);
      } else {
        ranges.push({ startMin, endMin });
      }
    }
    // A window wrapping the visitor's midnight shows as two ranges;
    // join them so it reads as one (e.g. 7 PM–3 AM, not two pieces).
    if (
      ranges.length > 1 &&
      ranges[0].startMin === 0 &&
      ranges[ranges.length - 1].endMin === 1440
    ) {
      const first = ranges.shift()!;
      const last = ranges.pop()!;
      ranges.push({ startMin: last.startMin, endMin: 1440 + first.endMin });
    }
    return { name, ranges };
  });

  // Closest half hour: most people working, visitor working if possible,
  // then the smallest total bend (slot distance to each person's window).
  const distance = (person: number, slot: number): number => {
    let best = strip.length;
    strip.forEach((s, i) => {
      if (!s.ok[person]) return;
      const d = Math.abs(i - slot);
      best = Math.min(best, d, strip.length - d);
    });
    return best;
  };
  let closest: OverlapExplanation["closest"] = null;
  let bestKey: number[] | null = null;
  strip.forEach((slot, i) => {
    const count = slot.ok.filter(Boolean).length;
    const bend = names.reduce((sum, _, person) => sum + distance(person, i), 0);
    const key = [count, slot.ok[0] ? 1 : 0, -bend];
    if (
      !bestKey ||
      key[0] > bestKey[0] ||
      (key[0] === bestKey[0] &&
        (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))
    ) {
      bestKey = key;
      closest = {
        startMin: i * 30,
        missing: names.filter((_, person) => !slot.ok[person]),
      };
    }
  });
  return { windows, closest };
}

// ------------------------------------------------------------------ ics ---

function icsEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function icsUtcStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function icsDateOnly(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

function nextDayStr(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

function wrapIcs(lines: string[]): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Globe At Once//EN",
    "BEGIN:VEVENT",
    ...lines,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

interface HolidayEventArgs {
  holidayName: string;
  dateStr: string;
  cityName: string;
  countryName: string;
  now?: Date;
}

interface ClockChangeEventArgs {
  cityName: string;
  countryName: string;
  change: ClockChange;
  now?: Date;
}

/* One title/details per event, shared by the .ics file and the Google /
   Outlook links so all three routes carry the same words and dates. */
function holidayEvent(args: HolidayEventArgs) {
  return {
    title: `${args.holidayName}, public holiday in ${args.countryName}`,
    details: `Public holiday in ${args.cityName}, ${args.countryName}. Added from Globe At Once.`,
  };
}

function clockChangeEvent(args: ClockChangeEventArgs) {
  const forward = args.change.afterOffset > args.change.beforeOffset;
  return {
    title: `Clock moves ${forward ? "forward" : "back"} in ${args.cityName}, ${args.countryName}`,
    details: `The clock in ${args.cityName} moves one hour ${forward ? "forward" : "back"}. Recurring calls shift with it. Added from Globe At Once.`,
    start: args.change.date,
    end: new Date(args.change.date.getTime() + 3600000),
  };
}

/** All-day calendar event for a public holiday. */
export function buildHolidayIcs(args: HolidayEventArgs): string {
  const ev = holidayEvent(args);
  return wrapIcs([
    `UID:globeatonce-holiday-${args.dateStr}-${args.countryName.replace(/\s+/g, "-").toLowerCase()}@globeatonce`,
    `DTSTAMP:${icsUtcStamp(args.now ?? new Date())}`,
    `DTSTART;VALUE=DATE:${icsDateOnly(args.dateStr)}`,
    `DTEND;VALUE=DATE:${icsDateOnly(nextDayStr(args.dateStr))}`,
    `SUMMARY:${icsEscape(ev.title)}`,
    `DESCRIPTION:${icsEscape(ev.details)}`,
  ]);
}

/** Timed calendar event for a clock change (one hour, at the change). */
export function buildClockChangeIcs(args: ClockChangeEventArgs): string {
  const ev = clockChangeEvent(args);
  return wrapIcs([
    `UID:globeatonce-clock-${icsUtcStamp(ev.start)}-${args.cityName.replace(/\s+/g, "-").toLowerCase()}@globeatonce`,
    `DTSTAMP:${icsUtcStamp(args.now ?? new Date())}`,
    `DTSTART:${icsUtcStamp(ev.start)}`,
    `DTEND:${icsUtcStamp(ev.end)}`,
    `SUMMARY:${icsEscape(ev.title)}`,
    `DESCRIPTION:${icsEscape(ev.details)}`,
  ]);
}

/* One-tap web options next to the .ics download: Google Calendar template
   link and Outlook compose deeplink, pre-filled with the same event. */
export interface CalendarLinks {
  google: string;
  outlook: string;
}

function googleLink(title: string, details: string, dates: string): string {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    details,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

function outlookLink(
  title: string,
  details: string,
  startdt: string,
  enddt: string,
  allday: boolean,
): string {
  const q = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: title,
    body: details,
    startdt,
    enddt,
    allday: String(allday),
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q.toString()}`;
}

/** Google/Outlook links for the all-day holiday event. */
export function holidayCalendarLinks(args: HolidayEventArgs): CalendarLinks {
  const ev = holidayEvent(args);
  const endStr = nextDayStr(args.dateStr);
  return {
    google: googleLink(
      ev.title,
      ev.details,
      `${icsDateOnly(args.dateStr)}/${icsDateOnly(endStr)}`,
    ),
    outlook: outlookLink(
      ev.title,
      ev.details,
      `${args.dateStr}T00:00:00`,
      `${endStr}T00:00:00`,
      true,
    ),
  };
}

/** Google/Outlook links for the timed clock-change event (UTC). */
export function clockChangeCalendarLinks(
  args: ClockChangeEventArgs,
): CalendarLinks {
  const ev = clockChangeEvent(args);
  return {
    google: googleLink(
      ev.title,
      ev.details,
      `${icsUtcStamp(ev.start)}/${icsUtcStamp(ev.end)}`,
    ),
    outlook: outlookLink(
      ev.title,
      ev.details,
      ev.start.toISOString().replace(/\.\d{3}Z$/, "Z"),
      ev.end.toISOString().replace(/\.\d{3}Z$/, "Z"),
      false,
    ),
  };
}

interface CallWindowEventArgs {
  cityName: string;
  countryName: string;
  start: Date;
  end: Date;
  /** Both local times, written by the same formatter as the page. */
  bothTimes: string;
  now?: Date;
}

function callWindowEvent(args: CallWindowEventArgs) {
  return {
    title: `Call window with ${args.cityName}, ${args.countryName}`,
    details: `Working hours overlap: ${args.bothTimes}. Added from Globe At Once.`,
    start: args.start,
    end: args.end,
  };
}

/** Timed calendar event for a call window, same interval as the page. */
export function buildCallWindowIcs(args: CallWindowEventArgs): string {
  const ev = callWindowEvent(args);
  return wrapIcs([
    `UID:globeatonce-call-${icsUtcStamp(ev.start)}-${args.cityName.replace(/\s+/g, "-").toLowerCase()}@globeatonce`,
    `DTSTAMP:${icsUtcStamp(args.now ?? new Date())}`,
    `DTSTART:${icsUtcStamp(ev.start)}`,
    `DTEND:${icsUtcStamp(ev.end)}`,
    `SUMMARY:${icsEscape(ev.title)}`,
    `DESCRIPTION:${icsEscape(ev.details)}`,
  ]);
}

/** Google/Outlook links for the same call window (UTC). */
export function callWindowCalendarLinks(
  args: CallWindowEventArgs,
): CalendarLinks {
  const ev = callWindowEvent(args);
  return {
    google: googleLink(
      ev.title,
      ev.details,
      `${icsUtcStamp(ev.start)}/${icsUtcStamp(ev.end)}`,
    ),
    outlook: outlookLink(
      ev.title,
      ev.details,
      ev.start.toISOString().replace(/\.\d{3}Z$/, "Z"),
      ev.end.toISOString().replace(/\.\d{3}Z$/, "Z"),
      false,
    ),
  };
}

export function downloadIcs(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { COUNTRIES };
