"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { DAY_NAMES, findCountry } from "@/lib/data";
import {
  HolidayResult,
  addSaved,
  buildMultiShareSearch,
  displayHolidays,
  fetchHolidays,
  isSaved,
  loadSaved,
  persistSaved,
  removeSaved,
  sameYourPlace,
  savedId,
} from "@/lib/pro";
import { trackEvent } from "@/lib/analytics";
import {
  AppDispatch,
  PlaceInput,
  RootState,
  backToEntry,
  openComparisonPlace,
  openGroupCall,
} from "@/lib/store";
import {
  formatClock,
  formatDateLine,
  formatGap,
  gapHours,
  hourLabel,
  nextClockChange,
  statusNow,
  zonedParts,
} from "@/lib/time";

function todayStrIn(tz: string, now: Date): string {
  const p = zonedParts(tz, now);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export default function Comparison() {
  const dispatch = useDispatch<AppDispatch>();
  const places = useSelector((s: RootState) => s.place.comparison);
  const hourCycle = useSelector((s: RootState) => s.prefs.hourCycle);
  const yourPlace = useSelector((s: RootState) => s.yourPlace);
  const [now, setNow] = useState(() => new Date());
  const [savedList, setSavedList] = useState(() => loadSaved());
  const [copied, setCopied] = useState(false);
  const [holidayByCountry, setHolidayByCountry] = useState<
    Record<string, HolidayResult>
  >({});

  const visitorTz =
    yourPlace.place?.tz ??
    yourPlace.browserTz ??
    Intl.DateTimeFormat().resolvedOptions().timeZone;
  const visitorCountry = yourPlace.place
    ? findCountry(yourPlace.place.countryCode)
    : undefined;

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    const codes = [...new Set(places.map((p) => p.countryCode))].filter(
      (code) => !holidayByCountry[code],
    );
    if (codes.length === 0) return;
    (async () => {
      const entries = await Promise.all(
        codes.map(async (code) => [code, await fetchHolidays(code)] as const),
      );
      if (alive) {
        setHolidayByCountry((prev) => ({
          ...prev,
          ...Object.fromEntries(entries),
        }));
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places]);

  // Clock-change scan walks 370 days — once per place per day, not per tick.
  const dayKey = Math.floor(now.getTime() / 86400000);
  const changes = useMemo(
    () => places.map((p) => nextClockChange(p.tz, new Date(dayKey * 86400000))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [places, dayKey],
  );

  const toggleSave = (p: PlaceInput) => {
    const next = isSaved(savedList, p)
      ? removeSaved(savedList, savedId(p))
      : addSaved(savedList, { ...p });
    setSavedList(next);
    persistSaved(next);
    if (!isSaved(savedList, p)) trackEvent("place_saved");
  };

  const copyLink = async () => {
    const carryYourPlace =
      (yourPlace.source === "manual" || yourPlace.source === "session") &&
      yourPlace.place &&
      !sameYourPlace(yourPlace.place, yourPlace.browserPlace)
        ? yourPlace.place
        : null;
    const url = `${window.location.origin}${window.location.pathname}${buildMultiShareSearch(places, carryYourPlace)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    trackEvent("share_copied", { places: places.length });
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const visitorStatus = visitorCountry
    ? statusNow(
        visitorTz,
        now,
        visitorCountry.weekend,
        visitorCountry.workStart,
        visitorCountry.workEnd,
      )
    : null;

  return (
    <div className="mx-auto w-full max-w-[80rem]">
      <div className="mb-3">
        <Button onClick={() => dispatch(backToEntry())}>← Check another place</Button>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker" style={{ color: "var(--accent)" }}>
            Comparison, {places.length} places
          </p>
          <h2 className="font-serif-d text-4xl sm:text-5xl font-black leading-none mt-1">
            Places at once
          </h2>
          <p className="mt-1 text-sm opacity-70">
            Status is estimated from typical hours and weekends, not live
            presence.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copyLink}>
            {copied ? "Link copied ✓" : "Copy link"}
          </Button>
          <Button
            className="calendar-btn"
            onClick={() => { trackEvent("group_call_opened", { places: places.length }); dispatch(openGroupCall(places)); }}
          >
            Group call time
          </Button>
        </div>
      </div>

      {/* your place summary */}
      <section className="card stub mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div>
            <p className="kicker" style={{ color: "var(--accent)" }}>
              Your place
              {yourPlace.place
                ? `, ${yourPlace.place.cityName}, ${yourPlace.place.countryName}`
                : ""}
            </p>
            <p className="font-mono-d text-4xl sm:text-5xl font-bold leading-none mt-1">
              {formatClock(visitorTz, now, hourCycle)}
            </p>
            <p className="font-serif-d italic mt-1">
              {formatDateLine(visitorTz, now)}
            </p>
          </div>
          {visitorCountry && visitorStatus && (
            <div className="ml-auto text-right">
              <p
                className="font-serif-d text-2xl font-black"
                style={{
                  color:
                    visitorStatus === "Working" ? "var(--ok)" : "var(--accent)",
                }}
              >
                {visitorStatus}
              </p>
              <p className="text-sm opacity-70 mt-1">
                Weekend:{" "}
                {visitorCountry.weekend.map((d) => DAY_NAMES[d]).join(" & ")} ·{" "}
                {hourLabel(visitorCountry.workStart, hourCycle)}–
                {hourLabel(visitorCountry.workEnd, hourCycle)}
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="mt-5 columns-1 gap-5 md:columns-2 [&>section]:mb-5 [&>section]:break-inside-avoid">
        {places.map((p, i) => {
          const country = findCountry(p.countryCode);
          const weekend = country?.weekend ?? [0, 6];
          const status = statusNow(p.tz, now, weekend, p.workStart, p.workEnd);
          const holidayData = holidayByCountry[p.countryCode];
          const today = todayStrIn(p.tz, now);
          const todayHoliday = holidayData?.holidays.find(
            (h) => h.date === today,
          );
          // Same display rule as the results list: remaining this year,
          // else complete next year. (Today's holiday, if any, is shown
          // separately above this line.)
          const nextHoliday = holidayData
            ? displayHolidays(holidayData.holidays, today).find(
                (h) => h.date > today,
              )
            : undefined;
          const change = changes[i];
          const saved = isSaved(savedList, p);
          return (
            <section
              key={`${p.countryCode}|${p.cityName}|${p.label}`}
              className="card stub p-5"
            >
              <p className="kicker" style={{ color: "var(--accent)" }}>
                {p.label ? `${p.label}, ` : ""}
                {p.countryName}
              </p>
              <h3 className="font-serif-d text-3xl font-black leading-none mt-1">
                {p.cityName}
              </h3>
              <p className="font-mono-d text-4xl font-bold leading-none mt-3">
                {formatClock(p.tz, now, hourCycle)}
              </p>
              <p className="font-serif-d italic mt-1">
                {formatDateLine(p.tz, now)}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
                <span
                  className="font-serif-d text-xl font-black"
                  style={{
                    color: status === "Working" ? "var(--ok)" : "var(--accent)",
                  }}
                >
                  {status}
                </span>
                <span className="font-mono-d">
                  {formatGap(gapHours(p.tz, visitorTz, now))}
                </span>
              </div>
              <p className="mt-2 text-sm">
                Weekend: {weekend.map((d) => DAY_NAMES[d]).join(" & ")} ·{" "}
                {hourLabel(p.workStart, hourCycle)}–
                {hourLabel(p.workEnd, hourCycle)}
              </p>
              <p className="mt-1 text-sm">
                {!holidayData
                  ? "Holiday check…"
                  : holidayData.error
                    ? "Holiday data not available."
                    : todayHoliday
                      ? `Holiday today: ${todayHoliday.name}.`
                      : nextHoliday
                        ? `Next holiday: ${nextHoliday.name}, ${nextHoliday.date}.`
                        : "No holiday today."}
              </p>
              <p className="mt-1 text-sm">
                {change
                  ? `Next clock change: ${change.date.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}.`
                  : "No clock change in the next 12 months."}
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button
                  type="primary"
                  onClick={() => dispatch(openComparisonPlace(p))}
                >
                  Full page →
                </Button>
                <Button
                  type={saved ? "primary" : "default"}
                  onClick={() => toggleSave(p)}
                >
                  {saved ? "Saved ✓" : "Save this place"}
                </Button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
