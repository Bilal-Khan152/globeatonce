"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button, DatePicker, Dropdown, InputNumber, Select } from "antd";
import dayjs from "dayjs";
import { useDispatch, useSelector } from "react-redux";
import { DAY_NAMES, findCountry } from "@/lib/data";
import { trackEvent } from "@/lib/analytics";
import AlmanacTooltip from "@/components/AlmanacTooltip";
import { copyLinkWithToast } from "@/lib/copy-link";
import {
  AppDispatch,
  RootState,
  backToComparison,
  backToEntry,
} from "@/lib/store";
import {
  callDayLabel,
  findCallWindows,
  formatCallInterval,
  formatClock,
  formatDateLine,
  formatGap,
  formatOffset,
  formatShort,
  formatTime,
  gapHours,
  hourLabel,
  nextClockChange,
  offsetMinutes,
  overlapStrip,
  statusNow,
  zonedParts,
} from "@/lib/time";

interface LongWeekend {
  startDate: string;
  endDate: string;
  dayCount: number;
}
import { EXTRAS } from "@/lib/data";
import {
  Holiday,
  HolidayResult,
  addSaved,
  CalendarLinks,
  buildCallWindowIcs,
  buildClockChangeIcs,
  callWindowCalendarLinks,
  buildHolidayIcs,
  clockChangeCalendarLinks,
  buildShareSearch,
  displayHolidays,
  downloadIcs,
  fetchHolidays,
  futureCheck,
  holidayCalendarLinks,
  isSaved,
  loadSaved,
  persistSaved,
  refineClockChange,
  removeSaved,
  sameYourPlace,
  savedId,
} from "@/lib/pro";
import { TZ_TO_COUNTRY } from "@/lib/tz-country";
import { relatedPairLinksFor } from "@/lib/seo-pairs";

/** Rates: big ones get 2 decimals, small ones keep enough significant
 *  decimals that a tiny rate never rounds to 0. */
function formatRate(x: number): string {
  if (!Number.isFinite(x) || x <= 0) return "n/a";
  if (x >= 100)
    return x.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  if (x >= 1) return String(Number(x.toFixed(4)));
  return String(Number(x.toPrecision(4)));
}

function formatMoney(x: number): string {
  return x.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Whole days from the place's local today (YYYY-MM-DD) to a date. */
function daysUntil(dateStr: string, todayStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [ty, tm, td] = todayStr.split("-").map(Number);
  return Math.round(
    (Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000,
  );
}

/**
 * "Add to calendar" as a tidy choice: Google and Outlook open pre-filled
 * in the browser; the .ics file suits Apple Calendar and desktop apps.
 */
function CalendarChoices({
  label,
  links,
  onIcs,
}: {
  label: string;
  links: CalendarLinks;
  onIcs: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="kicker opacity-70">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
      <Button size="small" className="calendar-btn" href={links.google} target="_blank" rel="noreferrer">
        Google Calendar
      </Button>
      <Button size="small" className="calendar-btn" href={links.outlook} target="_blank" rel="noreferrer">
        Outlook
      </Button>
      <Button size="small" className="calendar-btn" onClick={onIcs}>
        .ics file
      </Button>
      </div>
    </div>
  );
}

export default function Results() {
  const dispatch = useDispatch<AppDispatch>();
  const place = useSelector((s: RootState) => s.place);
  const hourCycle = useSelector((s: RootState) => s.prefs.hourCycle);
  const country = findCountry(place.countryCode);
  const weekend = country?.weekend ?? [0, 6];

  const [now, setNow] = useState(() => new Date());
  const [workStart, setWorkStart] = useState(place.workStart);
  const [workEnd, setWorkEnd] = useState(place.workEnd);
  const [holidays, setHolidays] = useState<Holiday[] | null>(null);
  const [holidayError, setHolidayError] = useState(false);
  const [longWeekends, setLongWeekends] = useState<LongWeekend[]>([]);
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [rateUpdated, setRateUpdated] = useState<string | null>(null);
  const [rateFailed, setRateFailed] = useState(false);
  const [convAmount, setConvAmount] = useState<number>(100);
  const [holidayResult, setHolidayResult] = useState<HolidayResult | null>(null);
  const [visitorHolidayResult, setVisitorHolidayResult] =
    useState<HolidayResult | null>(null);
  const [savedList, setSavedList] = useState(() => loadSaved());
  const [showAllHolidays, setShowAllHolidays] = useState(false);
  const [futureDate, setFutureDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const extras = EXTRAS[place.countryCode];

  // Stable option lists so the AntD selects do not rebuild 24 options
  // on every per-second tick render.
  const startHourOptions = useMemo(
    () =>
      Array.from({ length: 24 }, (_, h) => ({
        value: h,
        label: hourLabel(h, hourCycle),
      })),
    [hourCycle],
  );
  const endHourOptions = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => i + 1).map((h) => ({
        value: h,
        label: hourLabel(h, hourCycle),
      })),
    [hourCycle],
  );

  // Your place: the visitor's own side of the comparison. Manual/session
  // choice wins; default is derived from the browser zone. Unmapped
  // browser zone with no choice keeps the raw browser zone, as before.
  const yourPlace = useSelector((s: RootState) => s.yourPlace);
  const visitorTz =
    yourPlace.place?.tz ??
    yourPlace.browserTz ??
    Intl.DateTimeFormat().resolvedOptions().timeZone;
  const visitorCountryCode =
    yourPlace.place?.countryCode ?? TZ_TO_COUNTRY[visitorTz];
  const visitorCountry = visitorCountryCode
    ? findCountry(visitorCountryCode)
    : undefined;
  const visitorWeekend = visitorCountry?.weekend ?? [0, 6];
  const visitorWorkStart = visitorCountry?.workStart ?? 9;
  const visitorWorkEnd = visitorCountry?.workEnd ?? 17;
  const visitorCurrency = visitorCountryCode
    ? EXTRAS[visitorCountryCode]?.currencyCode || undefined
    : undefined;
  const selectedCurrency = extras?.currencyCode || undefined;

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    // Exchange rates, fetched once per results page from the free no-key
    // open.er-api.com endpoint (CORS-enabled, base USD). A failure only
    // affects the converter section of the almanac box, never the page.
    let alive = true;
    (async () => {
      try {
        const r = await fetch("https://open.er-api.com/v6/latest/USD");
        if (!r.ok) throw new Error("rate fetch failed");
        const data = await r.json();
        if (!alive) return;
        if (data?.result === "success" && data.rates) {
          setRates(data.rates as Record<string, number>);
          setRateUpdated(
            typeof data.time_last_update_utc === "string"
              ? data.time_last_update_utc
              : null,
          );
        } else {
          setRateFailed(true);
        }
      } catch {
        if (alive) setRateFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    // Holidays: Nager.Date previous + current + next year merged, or the
    // embedded Google-calendar backup for the 10 countries Nager leaves
    // empty. Shared with the saved-places screen via lib/pro. The list
    // shown is filtered by displayHolidays; the full set stays for the
    // future-date check.
    const year = new Date().getFullYear();
    const years = [year - 1, year, year + 1];
    const fetchList = async <T,>(url: string): Promise<T[] | null> => {
      try {
        const r = await fetch(url);
        if (!r.ok) return null;
        const data = await r.json();
        return Array.isArray(data) ? (data as T[]) : null;
      } catch {
        return null;
      }
    };
    (async () => {
      const result = await fetchHolidays(place.countryCode);
      if (!alive) return;
      setHolidayResult(result);
      setHolidayError(result.error);
      setHolidays(result.holidays);
      // No long-weekend data exists for the backup-source countries (it is a
      // Nager.Date product), so skip there rather than fake it.
      if (result.source === "google") {
        setLongWeekends([]);
        return;
      }
      const lists = await Promise.all(
        years.map((y) =>
          fetchList<LongWeekend>(
            `https://date.nager.at/api/v3/LongWeekend/${y}/${place.countryCode}`,
          ),
        ),
      );
      if (!alive) return;
      const byKey = new Map<string, LongWeekend>();
      for (const list of lists) {
        if (!list) continue;
        for (const lw of list) byKey.set(`${lw.startDate}|${lw.endDate}`, lw);
      }
      setLongWeekends(
        [...byKey.values()].sort((a, b) => a.startDate.localeCompare(b.startDate)),
      );
    })();
    return () => {
      alive = false;
    };
  }, [place.countryCode]);

  // Holidays on your side too: a call window needs both sides working,
  // so your holiday blocks the overlap just like theirs.
  useEffect(() => {
    let alive = true;
    if (!visitorCountryCode || visitorCountryCode === place.countryCode) {
      setVisitorHolidayResult(null);
      return;
    }
    fetchHolidays(visitorCountryCode).then((result) => {
      if (alive) setVisitorHolidayResult(result);
    });
    return () => {
      alive = false;
    };
  }, [visitorCountryCode, place.countryCode]);

  const status = statusNow(place.tz, now, weekend, workStart, workEnd);
  const gap = gapHours(place.tz, visitorTz, now);
  // Rescan for a clock change once per day, not once per tick: `now`
  // changes every second and the scan walks 370 days of offset checks.
  const dayKey = Math.floor(now.getTime() / 86400000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const change = useMemo(() => nextClockChange(place.tz, now), [place.tz, dayKey]);
  const changeGap = change
    ? (change.afterOffset - offsetMinutes(visitorTz, change.date)) / 60
    : null;
  // Holiday dates on both sides feed the one overlap calculation.
  // While either side is still loading, windows are provisional and the
  // page says so; missing data is never treated as "not a holiday".
  const targetHolidayDates = useMemo(
    () => new Set((holidays ?? []).map((h) => h.date)),
    [holidays],
  );
  const visitorHolidayDates = useMemo(
    () =>
      new Set(
        (visitorCountryCode === place.countryCode
          ? (holidays ?? [])
          : (visitorHolidayResult?.holidays ?? [])
        ).map((h) => h.date),
      ),
    [holidays, visitorHolidayResult, visitorCountryCode, place.countryCode],
  );
  const holidaysLoading =
    holidays === null ||
    (!!visitorCountryCode &&
      visitorCountryCode !== place.countryCode &&
      visitorHolidayResult === null);
  const overlapOptions = useMemo(
    () => ({
      targetHolidays: targetHolidayDates,
      visitorHolidays: visitorHolidayDates,
    }),
    [targetHolidayDates, visitorHolidayDates],
  );
  const strip = useMemo(
    () =>
      overlapStrip(
        place.tz,
        visitorTz,
        now,
        weekend,
        visitorWeekend,
        workStart,
        workEnd,
        visitorWorkStart,
        visitorWorkEnd,
        overlapOptions,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [place.tz, visitorTz, workStart, workEnd, visitorCountryCode, overlapOptions, dayKey],
  );
  const yourLabel = yourPlace.place
    ? `your time in ${yourPlace.place.cityName}`
    : "your time";
  const intervalText = (w: { start: Date; end: Date }) =>
    formatCallInterval(w, place.tz, place.cityName, visitorTz, yourLabel, hourCycle);

  const todayStr = (() => {
    const p = zonedParts(place.tz, now);
    return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
  })();
  const todayHoliday = holidays?.find((h) => h.date === todayStr);
  const visitorTodayStr = (() => {
    const p = zonedParts(visitorTz, now);
    return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
  })();
  const visitorTodayHoliday = (
    visitorCountryCode === place.countryCode
      ? holidays
      : visitorHolidayResult?.holidays
  )?.find((h) => h.date === visitorTodayStr);
  const visitorWeekendToday = visitorWeekend.includes(
    zonedParts(visitorTz, now).weekday,
  );
  // Display rule: remaining holidays of this year (place's local year),
  // or the complete next year when none remain.
  const upcomingAll = displayHolidays(holidays ?? [], todayStr);
  const upcoming = showAllHolidays ? upcomingAll : upcomingAll.slice(0, 3);
  const nextHoliday = upcomingAll[0];
  // Next useful window: open now, later today, or the next eligible day.
  // A window that already ended today is never the main recommendation.
  const minuteKey = Math.floor(now.getTime() / 60000);
  const callWindows = useMemo(
    () =>
      findCallWindows(
        place.tz,
        visitorTz,
        now,
        weekend,
        visitorWeekend,
        workStart,
        workEnd,
        visitorWorkStart,
        visitorWorkEnd,
        overlapOptions,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [place.tz, visitorTz, workStart, workEnd, visitorCountryCode, overlapOptions, minuteKey],
  );
  const nextWindow = callWindows.next;
  // One exact interval set for summary, strip list, share text and
  // calendar. Each side is labelled with its own place, and the day
  // label carries the explicit date in the visitor's own zone.
  const overlapRanges = callWindows.today.map(intervalText);
  const nextWindowDay = nextWindow
    ? callDayLabel(visitorTz, nextWindow.start, now)
    : null;
  const bestWindow = nextWindow
    ? `${callWindows.availableNow ? "Available now" : `Next overlap ${nextWindowDay}`}: ${intervalText(nextWindow)}`
    : null;
  // Same display year as the holiday list above.
  const displayYear = upcomingAll[0]?.date.slice(0, 4);
  const nextLongWeekend = displayYear
    ? longWeekends.find(
        (lw) =>
          lw.startDate.startsWith(`${displayYear}-`) &&
          daysUntil(lw.startDate, todayStr) >= -3,
      )
    : undefined;

  const sharePreview = nextWindow
    ? `Best call window with ${place.cityName}, ${nextWindowDay}: ${intervalText(nextWindow)}.`
    : `Working hours in ${place.cityName} and your place do not overlap in the next 14 days. Someone has to bend a little.`;

  const placeSaved = isSaved(savedList, place);
  const toggleSave = () => {
    const next = placeSaved
      ? removeSaved(savedList, savedId(place))
      : addSaved(savedList, {
          label: place.label,
          countryCode: place.countryCode,
          countryName: place.countryName,
          cityName: place.cityName,
          tz: place.tz,
          workStart,
          workEnd,
        });
    setSavedList(next);
    persistSaved(next);
    if (!placeSaved) trackEvent("place_saved");
  };

  const copyLink = async () => {
    // Carry your-place in the link only when it is a manual/session
    // choice that differs from the browser default.
    const carryYourPlace =
      (yourPlace.source === "manual" || yourPlace.source === "session") &&
      yourPlace.place &&
      !sameYourPlace(yourPlace.place, yourPlace.browserPlace)
        ? yourPlace.place
        : null;
    const url = `${window.location.origin}${window.location.pathname}${buildShareSearch(place, carryYourPlace)}`;
    await copyLinkWithToast(url, 1);
  };

  const future = futureDate
    ? futureCheck(place.tz, visitorTz, futureDate, weekend, holidayResult, now)
    : null;

  const flagUrl = `https://flagcdn.com/w320/${place.countryCode.toLowerCase()}.png`;

  return (
    <div className="mx-auto w-full max-w-[80rem]">
      <div className="mb-3 flex flex-wrap gap-2">
        {place.resultsFromCompare ? (
          <>
            <Button className="calendar-btn" onClick={() => dispatch(backToComparison())}>
              ← Back to comparison
            </Button>
            <Button className="btn-almanac" onClick={() => dispatch(backToEntry())}>
              Check another place
            </Button>
          </>
        ) : (
          <Button className="btn-almanac" onClick={() => dispatch(backToEntry())}>← Check another place</Button>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker" style={{ color: "var(--accent)" }}>
            The page for {place.label ? `${place.label}, ` : ""}{place.cityName}
          </p>
          <h2 className="font-serif-d text-4xl font-bold leading-tight mt-1">
            {place.cityName}, {place.countryName}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="btn-almanac" type={placeSaved ? "primary" : "default"} onClick={toggleSave}>
            {placeSaved ? "Saved ✓" : "Save this place"}
          </Button>
          <Button className="btn-almanac" onClick={copyLink}>Copy link</Button>
        </div>
      </div>

      {/* compact summary: the main answers first, no scrolling */}
      <section className="card mt-5 p-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Image
            src={flagUrl}
            alt={`Flag of ${place.countryName}`}
            width={64}
            height={44}
            className="border object-cover"
            style={{ width: 64, height: 44, borderColor: "var(--ink)" }}
            unoptimized
          />
          <div className="min-w-[200px]">
            <p className="kicker">Local time now · {formatOffset(offsetMinutes(place.tz, now))}</p>
            <p className="font-mono-d text-4xl sm:text-5xl font-bold leading-none tracking-tight mt-1 tabular-nums">
              {formatClock(place.tz, now, hourCycle)}
            </p>
            <p className="mt-1 opacity-80">{formatDateLine(place.tz, now)}</p>
          </div>
          <div className="flex flex-col items-start gap-1 sm:ml-auto sm:items-end">
            <span
              className="kicker inline-flex items-center border px-2 py-1"
              style={{
                borderColor: "var(--box-border)",
                background: status === "Working" ? "var(--accent-soft)" : "transparent",
                color: status === "Working" ? "var(--ok)" : "var(--accent)",
              }}
            >
              {status}
              {todayHoliday ? " (holiday)" : ""}
            </span>
            <p className="text-xs opacity-70">
              Estimated from typical hours, not live presence.
            </p>
            <p className="text-lg font-semibold leading-snug">{formatGap(gap)}</p>
            <p className="font-mono-d text-sm opacity-70 tabular-nums">
              your clock{yourPlace.place ? ` in ${yourPlace.place.cityName}` : ""}:{" "}
              {formatClock(visitorTz, now, hourCycle)}
            </p>
          </div>
        </div>
        <div
          className="mt-5 grid gap-4 border-t pt-4 md:grid-cols-3"
          style={{ borderColor: "var(--rule)" }}
        >
          <div>
            <p className="kicker opacity-70">Find a call window</p>
            <p className="mt-1">
              {holidaysLoading
                ? "Checking holidays on both sides…"
                : (bestWindow ?? "No overlap in the next 14 days. Someone has to bend a little.")}
              {!holidaysLoading && callWindows.pastToday.length > 0 && (
                <span className="block text-sm opacity-70">
                  Today&apos;s earlier overlap already ended.
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="kicker opacity-70">Next holiday</p>
            <p className="mt-1 tabular-nums">
              {holidays === null
                ? "Checking holidays…"
                : holidayError
                  ? "Not available right now"
                  : nextHoliday
                    ? `${nextHoliday.name}, ${nextHoliday.date}`
                    : "None listed"}
            </p>
          </div>
          <div>
            <p className="kicker opacity-70">Clock change</p>
            <p className="mt-1 tabular-nums">
              {change
                ? `${change.date.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })} (${formatOffset(change.beforeOffset)} to ${formatOffset(change.afterOffset)})`
                : "None in 12 months"}
            </p>
          </div>
        </div>
      </section>

      {/* balanced almanac grid (Bilal's variant 1): equal 01/02/03 row,
          wide 04, 7+5 almanac/future row, dashed share strip */}
      <div className="mt-5 flex flex-col gap-5">
        <div className="grid items-stretch gap-5 lg:grid-cols-3">
        {/* working week */}
        <section className="card flex h-full flex-col p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>№ 01 · The working week</p>
          <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">When they work, when they rest</h3>
          <p className="mt-3">
            Weekend:{" "}
            <strong>{weekend.map((d) => DAY_NAMES[d]).join(" & ") || "None"}</strong>
          </p>
          <p className="kicker mt-3 opacity-60">Typical hours</p>
          <p className="mt-1 text-sm opacity-80">
            Status is estimated from these hours and the weekend above.
            {country &&
            (workStart !== country.workStart || workEnd !== country.workEnd)
              ? " Hours below were changed by hand, so they win over the typical hours."
              : " Change them if this place keeps different hours."}
          </p>
          <div className="flex items-center gap-2 mt-2 flex-nowrap">
            <Select
              aria-label="Work starts"
              className="compact-select w-[88px]"
              value={workStart}
              options={startHourOptions}
              onChange={(v) => setWorkStart(v)}
            />
            <span>to</span>
            <Select
              aria-label="Work ends"
              className="compact-select w-[88px]"
              value={workEnd}
              options={endHourOptions}
              onChange={(v) => setWorkEnd(v)}
            />
            
          </div>
          <div className="h-4" />
          <div className="mt-auto grid grid-cols-7 gap-1 border-t pt-3 [margin-top:auto]" style={{ borderColor: "var(--rule)" }} aria-hidden>
            {DAY_NAMES.map((d, i) => (
              <div
                key={d}
                className="flex-1 text-center py-1.5 border-[1.5px] font-mono-d text-xs"
                style={{
                  borderColor: "var(--ink)",
                  background: weekend.includes(i) ? "var(--accent-soft)" : "var(--paper-card)",
                  fontWeight: weekend.includes(i) ? 700 : 400,
                }}
              >
                {d.slice(0, 3)}
              </div>
            ))}
          </div>
        </section>

        {/* clock change */}
        <section className="card flex h-full flex-col p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>№ 02 · The moving clock</p>
          <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">Next clock change</h3>
          {change ? (
            <>
              <p className="mt-3">
                On{" "}
                <strong>
                  {change.date.toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>{" "}
                the clock in {place.cityName} moves{" "}
                {change.afterOffset > change.beforeOffset ? "one hour forward" : "one hour back"} (
                {formatOffset(change.beforeOffset)} → {formatOffset(change.afterOffset)}).
              </p>
              <p className="mt-2">
                After that day the gap becomes{" "}
                <strong>{changeGap === null ? "unknown" : formatGap(changeGap)}</strong>. Recurring
                calls shift with it.
              </p>
              <div className="h-4" />
              <div className="mt-auto border-t pt-3" style={{ borderColor: "var(--rule)" }}>
              <CalendarChoices
                label="Add to calendar"
                links={clockChangeCalendarLinks({
                  cityName: place.cityName,
                  countryName: place.countryName,
                  change: refineClockChange(place.tz, change),
                })}
                onIcs={() =>
                  downloadIcs(
                    `clock-change-${place.cityName.toLowerCase().replace(/\s+/g, "-")}.ics`,
                    buildClockChangeIcs({
                      cityName: place.cityName,
                      countryName: place.countryName,
                      change: refineClockChange(place.tz, change),
                    }),
                  )
                }
              />
              </div>
            </>
          ) : (
            <p className="mt-3">
              No clock change in the next 12 months. The time in {place.cityName} stays{" "}
              {formatOffset(offsetMinutes(place.tz, now))} all year. The gap only moves when{" "}
              <em>your</em> clock moves.
            </p>
          )}
        </section>

        {/* holidays */}
        <section className="card flex h-full flex-col p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>№ 03 · Days off</p>
          <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">Public holidays</h3>
          {holidayError ? (
            <p className="mt-3" role="status">
              Holiday data is not available for {place.countryName} right now. That does not
              mean today is not a holiday. No made-up dates here.
            </p>
          ) : holidays === null ? (
            <p className="mt-3 font-mono-d" role="status" aria-live="polite">
              Checking holidays… today is not confirmed yet.
            </p>
          ) : (
            <>
              {todayHoliday ? (
                <p
                  className="mt-3 p-3 border-[1.5px] font-semibold"
                  style={{ background: "var(--accent-soft)", borderColor: "var(--ink)" }}
                >
                  Today is a holiday there: {todayHoliday.name}. Expect a slow reply.
                </p>
              ) : (
                <p className="mt-3">Today is not a public holiday there.</p>
              )}
              <p className="mt-2 text-xs opacity-70">
                Checked for {holidayResult?.coveredYears.join(" and ") || "the years listed"}.
                {upcomingAll.some((h) => h.global === false)
                  ? " Some holidays apply in one part of the country only, marked below."
                  : ""}
              </p>
              <ul className="mt-3 space-y-2">
                {upcoming.map((h) => {
                  const links = holidayCalendarLinks({
                    holidayName: h.name,
                    dateStr: h.date,
                    cityName: place.cityName,
                    countryName: place.countryName,
                  });
                  return (
                    <li key={h.date} className="flex items-center justify-between gap-3 border-b pb-2" style={{ borderColor: "var(--rule)" }}>
                      <span>
                        <strong>{h.name}</strong>
                        <span className="opacity-60"> · {h.date}</span>
                        {h.global === false && (
                          <span className="opacity-60"> · one part of the country</span>
                        )}
                      </span>
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <span className="font-mono-d">
                          {daysUntil(h.date, todayStr) === 0 ? "today" : `in ${daysUntil(h.date, todayStr)}d`}
                        </span>
                        <Dropdown
                          trigger={["click"]}
                          menu={{
                            className: "calendar-menu",
                            items: [
                              {
                                key: "google",
                                label: (
                                  <a href={links.google} target="_blank" rel="noreferrer">
                                    Google Calendar
                                  </a>
                                ),
                              },
                              {
                                key: "outlook",
                                label: (
                                  <a href={links.outlook} target="_blank" rel="noreferrer">
                                    Outlook
                                  </a>
                                ),
                              },
                              {
                                key: "ics",
                                label: ".ics file",
                                onClick: () =>
                                  downloadIcs(
                                    `holiday-${h.date}.ics`,
                                    buildHolidayIcs({
                                      holidayName: h.name,
                                      dateStr: h.date,
                                      cityName: place.cityName,
                                      countryName: place.countryName,
                                    }),
                                  ),
                              },
                            ],
                          }}
                        >
                          <Button
                            size="small"
                            className="calendar-btn"
                            aria-label={`Add ${h.name} to calendar`}
                          >
                            + Calendar
                          </Button>
                        </Dropdown>
                      </span>
                    </li>
                  );
                })}
                {upcoming.length === 0 && <li>No more listed holidays coming up.</li>}
              </ul>
              <div className="h-4" />
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
              {upcomingAll.length > 3 && (
                <Button
                  size="small"
                  className="calendar-btn"
                  onClick={() => setShowAllHolidays((v) => !v)}
                >
                  {showAllHolidays
                    ? "Show less"
                    : `Show all ${upcomingAll.length} holidays`}
                </Button>
              )}
              {nextLongWeekend && (
                <p className="text-sm opacity-80">
                  Long weekend: {nextLongWeekend.startDate} → {nextLongWeekend.endDate} ({nextLongWeekend.dayCount} days)
                </p>
              )}
              </div>
            </>
          )}
        </section>

        </div>
        {/* best time to call */}
        <section className="card p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kicker" style={{ color: "var(--accent)" }}>№ 04 · Meeting ground</p>
              <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">Best time to call</h3>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm opacity-80">
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 border" style={{ background: "var(--accent)", borderColor: "var(--ink)" }} />
                Working hours overlap
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 border" style={{ background: "var(--accent-soft)", borderColor: "var(--ink)" }} />
                One side active
              </span>
            </div>
          </div>
          <p className="mt-2 text-sm opacity-80">Today in {place.cityName}, half hour by half hour.</p>
          <div className="flex flex-wrap gap-[2px] mt-3" role="img" aria-label={`Best time to call chart for today in ${place.cityName}. Filled blocks show working hours overlap. One side active blocks are lighter.`}>
            {strip.map((s, i) => (
              <AlmanacTooltip
                key={i}
                title={
                  <>
                    <strong>
                      {formatShort(place.tz, s.startUtc, hourCycle)} to{" "}
                      {formatTime(place.tz, new Date(s.startUtc.getTime() + 30 * 60000), hourCycle)}
                    </strong>
                    <span className="block">
                      {s.fill >= 1
                        ? "Both sides are in working hours."
                        : s.fill > 0 && s.exactStart && s.exactEnd
                          ? `Working overlap ${formatTime(place.tz, s.exactStart, hourCycle)} to ${formatTime(place.tz, s.exactEnd, hourCycle)}.`
                          : s.oneSide
                            ? "One side is active."
                            : "Outside working overlap."}
                    </span>
                  </>
                }
              >
              <div
                aria-hidden="true"
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  height: 28,
                  background:
                    s.fill >= 1
                      ? "var(--accent)"
                      : s.fill > 0
                        ? `linear-gradient(to right, var(--accent) ${Math.round(s.fill * 100)}%, var(--accent-soft) ${Math.round(s.fill * 100)}%)`
                        : s.oneSide
                          ? "var(--accent-soft)"
                          : "transparent",
                  border: "1px solid var(--box-border)",
                }}
              />
              </AlmanacTooltip>
            ))}
          </div>
          <div className="flex justify-between font-mono-d text-xs mt-1 opacity-70">
            <span>{hourLabel(0, hourCycle)}</span>
            <span>{hourLabel(6, hourCycle)}</span>
            <span>{hourLabel(12, hourCycle)}</span>
            <span>{hourLabel(18, hourCycle)}</span>
            <span>{hourLabel(24, hourCycle)}</span>
          </div>
          {holidaysLoading ? (
            <p className="mt-3" role="status" aria-live="polite">
              Checking holidays on both sides before confirming the window…
            </p>
          ) : overlapRanges.length > 0 ? (
            <>
              <ul className="mt-3 space-y-1">
                {overlapRanges.map((r) => (
                  <li key={r} className="font-mono-d text-sm">{r}</li>
                ))}
              </ul>
              {callWindows.pastToday.length > 0 && !callWindows.availableNow && (
                <p className="mt-2 text-sm opacity-80">
                  The window above already ended today.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3">
              {todayHoliday && visitorTodayHoliday
                ? `Public holiday in both places today (${todayHoliday.name} there, ${visitorTodayHoliday.name} your side). No working overlap today.`
                : todayHoliday
                  ? `Public holiday in ${place.cityName} today (${todayHoliday.name}). No working overlap today.`
                  : visitorTodayHoliday
                    ? `Public holiday on your side today (${visitorTodayHoliday.name}). No working overlap today.`
                    : status === "Weekend" && visitorWeekendToday
                      ? "Weekend in both places today. No working overlap today."
                      : status === "Weekend"
                        ? `Weekend in ${place.cityName} today. No working overlap today.`
                        : visitorWeekendToday
                          ? "Weekend on your side today. No working overlap today."
                          : `No overlap between ${hourLabel(workStart, hourCycle)} to ${hourLabel(workEnd, hourCycle)} there and ${hourLabel(visitorWorkStart, hourCycle)} to ${hourLabel(visitorWorkEnd, hourCycle)} your time today. Someone has to bend a little.`}
            </p>
          )}
          {!holidaysLoading && nextWindow && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
              <p className="font-semibold">
                {callWindows.availableNow
                  ? `Available now: ${intervalText(nextWindow)}`
                  : `Next overlap ${nextWindowDay}: ${intervalText(nextWindow)}`}
              </p>
              <CalendarChoices
                label="Add call window to calendar"
                links={callWindowCalendarLinks({
                  cityName: place.cityName,
                  countryName: place.countryName,
                  start: nextWindow.start,
                  end: nextWindow.end,
                  bothTimes: intervalText(nextWindow),
                })}
                onIcs={() =>
                  downloadIcs(
                    `call-window-${place.cityName.toLowerCase().replace(/\s+/g, "-")}.ics`,
                    buildCallWindowIcs({
                      cityName: place.cityName,
                      countryName: place.countryName,
                      start: nextWindow.start,
                      end: nextWindow.end,
                      bothTimes: intervalText(nextWindow),
                    }),
                  )
                }
              />
            </div>
          )}
          {!holidaysLoading && !nextWindow && (
            <p className="mt-3 text-sm opacity-80">
              No overlap in the next 14 days either. Someone has to bend a little.
            </p>
          )}
        </section>

        <div className="grid items-stretch gap-5 lg:grid-cols-12">
        {/* country extras */}
        <section className="card-dashed flex h-full flex-col p-6 lg:col-span-7">
          <p className="kicker" style={{ color: "var(--accent)" }}>№ 05 · Almanac entry</p>
          <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">{place.countryName}, in brief</h3>
          <div className="mt-4 grid gap-6 border-t pt-4 md:grid-cols-2" style={{ borderColor: "var(--rule)" }}>
          {extras ? (
            <dl className="grid grid-cols-2 items-start gap-x-5 gap-y-4">
              <div>
                <dt className="kicker opacity-60">Capital</dt>
                <dd className="mt-0.5 font-semibold leading-snug">{extras.capital}</dd>
              </div>
              <div>
                <dt className="kicker opacity-60">Currency</dt>
                <dd className="mt-0.5 font-semibold leading-snug">{extras.currency}</dd>
              </div>
              <div>
                <dt className="kicker opacity-60">Languages</dt>
                <dd className="mt-0.5 font-semibold leading-snug">{extras.languages}</dd>
              </div>
              <div>
                <dt className="kicker opacity-60">Calling code</dt>
                <dd className="mt-0.5 font-semibold leading-snug">{extras.callingCode}</dd>
              </div>
              <div className="col-span-2">
                <dt className="kicker opacity-60">Time zone</dt>
                <dd className="mt-0.5 font-mono-d font-semibold leading-snug">{place.tz}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3">No almanac entry for this country yet.</p>
          )}
          {extras && selectedCurrency && visitorCurrency && (
            <div className="md:border-l md:pl-6" style={{ borderColor: "var(--rule)" }}>
              <p className="kicker" style={{ color: "var(--accent)" }}>
                In your money · {visitorCurrency}
              </p>
              {selectedCurrency === visitorCurrency ? (
                <p className="mt-2">
                  Same currency as yours ({selectedCurrency}), nothing to
                  convert.
                </p>
              ) : rateFailed ||
                (rates && (!rates[selectedCurrency] || !rates[visitorCurrency])) ? (
                <p className="mt-2">Exchange rate not available right now.</p>
              ) : !rates ? (
                <p className="mt-2 font-mono-d">
                  Looking up today&rsquo;s exchange rate…
                </p>
              ) : (
                <>
                  <p className="mt-2 font-mono-d">
                    1 {selectedCurrency} ={" "}
                    {formatRate(rates[visitorCurrency] / rates[selectedCurrency])}{" "}
                    {visitorCurrency}
                  </p>
                  <p className="font-mono-d">
                    1 {visitorCurrency} ={" "}
                    {formatRate(rates[selectedCurrency] / rates[visitorCurrency])}{" "}
                    {selectedCurrency}
                  </p>
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <InputNumber autoComplete="off" name="convert-amount"
                      min={0}
                      value={convAmount}
                      onChange={(v) => setConvAmount(v ?? 0)}
                    />
                    <span>{selectedCurrency} in your money:</span>
                    <strong className="font-mono-d">
                      {formatMoney(
                        (convAmount || 0) *
                          (rates[visitorCurrency] / rates[selectedCurrency]),
                      )}{" "}
                      {visitorCurrency}
                    </strong>
                  </div>
                  <p className="mt-2 text-xs opacity-60">
                    Market rate
                    {rateUpdated
                      ? `, updated ${new Date(rateUpdated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`
                      : ""}{" "}
                    . Your bank or transfer service will give
                    a little less.
                  </p>
                </>
              )}
            </div>
          )}
          </div>
        </section>

        {/* future date */}
        <section className="card flex h-full flex-col p-6 lg:col-span-5">
          <p className="kicker" style={{ color: "var(--accent)" }}>№ 06 · A date ahead</p>
          <h3 className="font-serif-d text-2xl font-bold leading-tight mt-1">Check a future date</h3>
          <div className="mt-4 flex flex-col gap-4">
          <div>
            <label className="kicker block mb-2" htmlFor="future-date">Date</label>
            <DatePicker autoComplete="off" name="future-date-picker"
              id="future-date"
              value={dayjs(futureDate)}
              format="DD MMM YYYY"
              allowClear={false}
              disabledDate={(d) => d.isBefore(dayjs(todayStr), "day")}
              onChange={(d) => {
                if (d) setFutureDate(d.format("YYYY-MM-DD"));
              }}
              className="almanac-datepicker"
            />
          </div>
          {future && (
            <div className="space-y-1 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
              <p>
                <strong>
                  {DAY_NAMES[future.weekday]}, {future.dateStr}
                </strong>{" "}
                in {place.cityName}: {future.isWeekend ? "weekend" : "working day"}.
              </p>
              <p>
                {holidays === null
                  ? "Checking holidays for that date…"
                  : !future.holidayKnown
                    ? "Holiday data not available for that date, so this is not confirmed."
                  : future.holiday
                    ? `Public holiday: ${future.holiday.name}.`
                    : "Not a public holiday."}
              </p>
              <p className="font-mono-d">
                {formatOffset(future.offsetMins)} that day, {formatGap(future.gapHrs)}
              </p>
              {future.changes.length > 0 ? (
                future.changes.map((c) => (
                  <p key={c.date.toISOString()}>
                    Clock change before then:{" "}
                    <strong>
                      {c.date.toLocaleDateString("en-GB", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </strong>
                    , one hour {c.afterOffset > c.beforeOffset ? "forward" : "back"} (
                    {formatOffset(c.beforeOffset)} → {formatOffset(c.afterOffset)}).
                  </p>
                ))
              ) : (
                <p>No clock change between today and that date.</p>
              )}
            </div>
          )}
          </div>
        </section>
        </div>
        {/* share preview */}
        <section className="card-dashed flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
          <p className="kicker opacity-70">№ 07 · Share it</p>
          <p className="mt-1 max-w-prose font-serif-d italic leading-snug">“{sharePreview}”</p>
        </div>
        <Button className="btn-almanac" type="primary" onClick={copyLink}>
            Copy link to this page
          </Button>
        </section>

      </div>

      <nav aria-label="Related time differences" className="mt-6">
        <p className="kicker" style={{ color: "var(--accent)" }}>Related time differences</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {relatedPairLinksFor(place.countryCode, place.cityName).map((r) => (
            <li key={r.slug}>
              <Link
                href={`/${r.slug}`}
                className="inline-block border px-3 py-1.5 text-sm font-semibold"
                style={{ borderColor: "var(--ink)", background: "var(--paper-card)", boxShadow: "2px 2px 0 var(--shadow)" }}
              >
                {r.from.city.name} to {r.to.city.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-4 text-center text-xs opacity-70">
        Coming later, once the data is right and not before: state-level holidays, alerts before a
        holiday or a clock change, and local events. No placeholders pretending to be real data.
      </p>
    </div>
  );
}
