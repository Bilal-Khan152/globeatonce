"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Input, Select } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { COUNTRIES, findCountry } from "@/lib/data";
import AlmanacTooltip from "@/components/AlmanacTooltip";
import {
  HolidayResult,
  OverlapPerson,
  SavedPlace,
  explainOverlap,
  groupOverlapRanges,
  fetchHolidays,
  loadSaved,
  savedId,
  multiOverlapStrip,
  overlapRangesUtc,
  persistSaved,
  removeSaved,
} from "@/lib/pro";
import {
  AppDispatch,
  RootState,
  backFromSaved,
  backToEntry,
  clearGroupSeed,
  setPlace,
} from "@/lib/store";
import {
  formatClock,
  formatDateLine,
  formatGap,
  formatShort,
  formatTime,
  gapHours,
  hourLabel,
  statusNow,
  zonedParts,
} from "@/lib/time";

const MAX_GROUP = 4;

function todayStrIn(tz: string, now: Date): string {
  const p = zonedParts(tz, now);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** One person's hours for today's group call. */
interface HoursState {
  start: number;
  end: number;
  off: boolean;
  /** Set by hand — counts even on a weekend/holiday. */
  edited: boolean;
  offReason: "weekend" | "holiday" | null;
}

/** Visitor-day minutes as a clock label, e.g. 19:00 -> "7 PM" / "19:00". */
function formatMin(min: number, hourCycle: "h12" | "h23"): string {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  if (hourCycle === "h12") {
    const suffix = h < 12 ? "AM" : "PM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function HoursRow({
  name,
  tz,
  now,
  hourCycle,
  weekend,
  hours,
  startOptions,
  endOptions,
  onChange,
  onRemove,
}: {
  name: string;
  tz: string;
  now: Date;
  hourCycle: "h12" | "h23";
  weekend: number[];
  hours: HoursState;
  startOptions: { value: number; label: string }[];
  endOptions: { value: number; label: string }[];
  onChange: (patch: Partial<HoursState>) => void;
  onRemove?: () => void;
}) {
  const status = statusNow(tz, now, weekend, hours.start, hours.end);
  const statusText =
    hours.off && hours.offReason === "holiday" && !hours.edited
      ? "Holiday today"
      : status;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <span className="w-[190px] shrink-0">
        <span className="block font-semibold leading-tight">{name}</span>
        <span className="block font-mono-d text-xs mt-0.5">
          {formatClock(tz, now, hourCycle)}{" "}
          <span
            className="font-sans font-semibold"
            style={{
              color: statusText === "Working" ? "var(--ok)" : "var(--accent)",
            }}
          >
            · {statusText}
          </span>
        </span>
      </span>
      <Select
        aria-label={`${name} work starts`}
        className="w-[104px]"
        value={hours.start}
        options={startOptions}
        disabled={hours.off}
        onChange={(v) => onChange({ start: v, off: false })}
      />
      <span>to</span>
      <Select
        aria-label={`${name} work ends`}
        className="w-[104px]"
        value={hours.end}
        options={endOptions}
        disabled={hours.off}
        onChange={(v) => onChange({ end: v, off: false })}
      />
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          autoComplete="off"
          type="checkbox"
          checked={hours.off}
          onChange={(e) => onChange({ off: e.target.checked })}
          className="h-5 w-5"
        />
        <span
          className="text-sm font-semibold"
          style={hours.off ? { color: "var(--accent)" } : undefined}
        >
          Off today
          {hours.off && !hours.edited && hours.offReason
            ? ` (${hours.offReason})`
            : ""}
        </span>
      </label>
      {onRemove && (
        <Button size="small" onClick={onRemove}>
          Remove
        </Button>
      )}
    </li>
  );
}

export default function SavedPlaces() {
  const dispatch = useDispatch<AppDispatch>();
  const hourCycle = useSelector((s: RootState) => s.prefs.hourCycle);
  const returnTo = useSelector((s: RootState) => s.place.returnTo);
  const returnCity = useSelector((s: RootState) => s.place.cityName);
  const groupSeed = useSelector((s: RootState) => s.place.groupSeed);
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [holidayByCountry, setHolidayByCountry] = useState<
    Record<string, HolidayResult>
  >({});
  // Group call: saved-place ids ticked, plus ad-hoc picks (not saved).
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [adhoc, setAdhoc] = useState<SavedPlace[]>([]);
  const [adhocCountry, setAdhocCountry] = useState("");
  const [adhocCity, setAdhocCity] = useState("");
  // Hand-set group-call hours, keyed by place id (visitor: "__you|<tz>").
  // No entry = defaults: place's hours, Off on its weekend/holiday today.
  const [hoursEdit, setHoursEdit] = useState<Record<string, HoursState>>({});
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  // Your place anchors the group day and every gap on this screen.
  const yourPlace = useSelector((s: RootState) => s.yourPlace);
  const visitorTz =
    yourPlace.place?.tz ??
    yourPlace.browserTz ??
    Intl.DateTimeFormat().resolvedOptions().timeZone;
  const visitorCountry = yourPlace.place
    ? findCountry(yourPlace.place.countryCode)
    : undefined;

  useEffect(() => {
    setSaved(loadSaved());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Arriving from a comparison's "Group call time": pre-tick those places
  // (as ad-hoc picks, max four) once, then clear the seed.
  useEffect(() => {
    if (groupSeed.length === 0) return;
    setAdhoc(
      groupSeed.slice(0, MAX_GROUP).map((p, i) => ({
        ...p,
        id: `adhoc|${p.countryCode}|${p.cityName}|seed${i}`,
      })),
    );
    setGroupIds([]);
    dispatch(clearGroupSeed());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupSeed]);

  useEffect(() => {
    let alive = true;
    const codes = [
      ...new Set([
        ...saved.map((p) => p.countryCode),
        ...adhoc.map((p) => p.countryCode),
        ...(visitorCountry ? [visitorCountry.code] : []),
      ]),
    ].filter((code) => !holidayByCountry[code]);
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
  }, [saved, adhoc, visitorCountry?.code]);

  const openPlace = (p: SavedPlace) => {
    dispatch(
      setPlace({
        label: p.label,
        countryCode: p.countryCode,
        countryName: p.countryName,
        cityName: p.cityName,
        tz: p.tz,
        workStart: p.workStart,
        workEnd: p.workEnd,
      }),
    );
  };

  const remove = (id: string) => {
    const next = removeSaved(saved, id);
    setSaved(next);
    persistSaved(next);
    setGroupIds((ids) => ids.filter((x) => x !== id));
    setHoursEdit((prev) => {
      const { [id]: _gone, ...rest } = prev;
      return rest;
    });
  };

  // Optional name for a saved place — set here, where it helps, not at entry.
  const renamePlace = (id: string) => {
    const label = renameText.trim().slice(0, 80);
    const target = saved.find((p) => p.id === id);
    setRenamingId(null);
    if (!target || label === target.label) return;
    const renamed = { ...target, label, id: savedId({ ...target, label }) };
    const next = saved
      .filter((p) => p.id === id || p.id !== renamed.id)
      .map((p) => (p.id === id ? renamed : p));
    setSaved(next);
    persistSaved(next);
    setGroupIds((ids) => ids.map((x) => (x === id ? renamed.id : x)));
    setHoursEdit((prev) => {
      if (!prev[id]) return prev;
      const { [id]: moved, ...rest } = prev;
      return { ...rest, [renamed.id]: moved };
    });
  };

  const groupPlaces: SavedPlace[] = [
    ...saved.filter((p) => groupIds.includes(p.id)),
    ...adhoc,
  ].slice(0, MAX_GROUP);
  const groupFull = groupPlaces.length >= MAX_GROUP;

  const toggleGroup = (id: string) => {
    setGroupIds((ids) => {
      if (ids.includes(id)) return ids.filter((x) => x !== id);
      if (ids.length + adhoc.length >= MAX_GROUP) return ids;
      return [...ids, id];
    });
  };

  const addAdhoc = () => {
    const country = findCountry(adhocCountry);
    const city = country?.cities.find((x) => x.name === adhocCity);
    if (!country || !city || groupFull) return;
    setAdhoc((list) => [
      ...list,
      {
        id: `adhoc|${country.code}|${city.name}|${list.length}`,
        label: "",
        countryCode: country.code,
        countryName: country.name,
        cityName: city.name,
        tz: city.tz,
        workStart: country.workStart,
        workEnd: country.workEnd,
      },
    ]);
    setAdhocCountry("");
    setAdhocCity("");
  };

  // Default hours for today: the place's own hours, but Off when today is
  // its weekend or a public holiday there. A hand edit wins over both.
  const resolveHours = (
    key: string,
    tz: string,
    weekend: number[],
    defStart: number,
    defEnd: number,
    countryCode?: string,
  ): HoursState => {
    const edit = hoursEdit[key];
    if (edit) return edit;
    const isWeekend = weekend.includes(zonedParts(tz, now).weekday);
    const holidayToday = countryCode
      ? holidayByCountry[countryCode]?.holidays.some(
          (h) => h.date === todayStrIn(tz, now),
        )
      : false;
    return {
      start: defStart,
      end: defEnd,
      off: isWeekend || !!holidayToday,
      edited: false,
      offReason: holidayToday ? "holiday" : isWeekend ? "weekend" : null,
    };
  };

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

  const visitorKey = `__you|${visitorTz}`;
  const visitorHours = resolveHours(
    visitorKey,
    visitorTz,
    visitorCountry?.weekend ?? [0, 6],
    visitorCountry?.workStart ?? 9,
    visitorCountry?.workEnd ?? 17,
    visitorCountry?.code,
  );
  const placeHours = groupPlaces.map((p) =>
    resolveHours(
      p.id,
      p.tz,
      findCountry(p.countryCode)?.weekend ?? [0, 6],
      p.workStart,
      p.workEnd,
      p.countryCode,
    ),
  );

  const applyHours = (
    key: string,
    current: HoursState,
    patch: Partial<HoursState>,
    place?: SavedPlace,
  ) => {
    const next: HoursState = { ...current, ...patch, edited: true };
    setHoursEdit((prev) => ({ ...prev, [key]: next }));
    if (!place) return;
    // Saved place: persist real hours back (Off is today-only, never saved).
    if (saved.some((p) => p.id === place.id)) {
      if (patch.start !== undefined || patch.end !== undefined) {
        const list = saved.map((p) =>
          p.id === place.id
            ? { ...p, workStart: next.start, workEnd: next.end }
            : p,
        );
        setSaved(list);
        persistSaved(list);
      }
    } else {
      // Ad-hoc place: session only.
      setAdhoc((list) =>
        list.map((p) =>
          p.id === place.id
            ? { ...p, workStart: next.start, workEnd: next.end }
            : p,
        ),
      );
    }
  };

  const visitor: OverlapPerson = {
    name: yourPlace.place ? `You, ${yourPlace.place.cityName}` : "You",
    tz: visitorTz,
    weekend: visitorCountry?.weekend ?? [0, 6],
    workStart: visitorHours.start,
    workEnd: visitorHours.end,
    off: visitorHours.off,
    ignoreWeekend: visitorHours.edited,
  };
  const people: OverlapPerson[] = groupPlaces.map((p, i) => ({
    name: p.label ? `${p.label}, ${p.cityName}` : p.cityName,
    tz: p.tz,
    weekend: findCountry(p.countryCode)?.weekend ?? [0, 6],
    workStart: placeHours[i].start,
    workEnd: placeHours[i].end,
    off: placeHours[i].off,
    ignoreWeekend: placeHours[i].edited,
  }));
  const strip = useMemo(
    () => multiOverlapStrip(visitor, people, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(visitor), JSON.stringify(people), now.getDate()],
  );
  const ranges = groupOverlapRanges(visitor, people, now);

  // No filled slot must never be a dead end: name who is off and why, or
  // whose hours miss whose in visitor time, plus the way out.
  const noOverlapLines: string[] = [];
  if (groupPlaces.length > 0 && ranges.length === 0) {
    const everyone = [
      { name: "You", hours: visitorHours, person: visitor },
      ...groupPlaces.map((p, i) => ({
        name: p.cityName,
        hours: placeHours[i],
        person: people[i],
      })),
    ];
    const offOnes = everyone.filter((e) => e.hours.off);
    for (const e of offOnes) {
      const isYou = e.name === "You";
      const why =
        !e.hours.edited && e.hours.offReason
          ? ` (${e.hours.offReason})`
          : "";
      noOverlapLines.push(
        `No overlap. ${e.name} ${isYou ? "are" : "is"} off today${why}. ` +
          `Untick “Off today” to include ${isYou ? "yourself" : "them"}.`,
      );
    }
    // What if the off ones were included at their shown hours?
    const hypothetical = offOnes.length
      ? multiOverlapStrip(
          { ...visitor, off: false, ignoreWeekend: true },
          people.map((p) => ({ ...p, off: false, ignoreWeekend: true })),
          now,
        )
      : strip;
    const hypotheticalRanges = overlapRangesUtc(hypothetical);
    if (offOnes.length && hypotheticalRanges.length > 0) {
      const r = hypotheticalRanges[0];
      const startParts = zonedParts(visitorTz, r.start);
      const startMin = startParts.hour * 60 + startParts.minute;
      const endMin = startMin + (r.end.getTime() - r.start.getTime()) / 60000;
      noOverlapLines.push(
        `Included, the overlap would be ${formatMin(startMin, hourCycle)} to ${formatMin(endMin, hourCycle)} your time.`,
      );
    } else {
      const { windows, closest } = explainOverlap(
        hypothetical,
        everyone.map((e) => e.name),
      );
      const windowText = windows
        .map((w) =>
          w.ranges.length
            ? `${w.name} ${w.ranges
                .map(
                  (r) =>
                    `${formatMin(r.startMin, hourCycle)}–${formatMin(r.endMin, hourCycle)}`,
                )
                .join(", ")}`
            : `${w.name} not working today`,
        )
        .join(" · ");
      noOverlapLines.push(
        `${offOnes.length ? "Even included, hours miss. " : "Hours miss. "}In your time: ${windowText}.`,
      );
      if (closest && closest.missing.length > 0) {
        noOverlapLines.push(
          `Closest is ${formatMin(closest.startMin, hourCycle)} your time. Only ${closest.missing.join(", ")} ${closest.missing.length === 1 ? "is" : "are"} out. Change their hours above to bend.`,
        );
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-[80rem]">
      <div className="mb-3 flex flex-wrap gap-2">
          <Button
            className="calendar-btn"
            onClick={() => dispatch(backFromSaved())}
          >
            {returnTo === "compare"
              ? "← Back to comparison"
              : returnTo === "results" && returnCity
                ? `← Back to ${returnCity}`
                : "← Back"}
          </Button>
          {(returnTo === "results" || returnTo === "compare") && (
            <Button onClick={() => dispatch(backToEntry())}>
              Check another place
            </Button>
          )}
      </div>
      <div>
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Your places
        </p>
        <h2 className="font-serif-d text-4xl sm:text-5xl font-black leading-none mt-1">
          Saved places
        </h2>
        <p className="mt-1 text-sm opacity-70">
          Status is estimated from typical hours and weekends, not live
          presence. Hours changed by hand are marked where they apply.
        </p>
      </div>

      {saved.length === 0 ? (
        <section className="card-dashed mt-5 p-5">
          <p className="font-serif-d text-2xl font-black">Nothing saved yet.</p>
          <p className="mt-2">
            Check a place, tap <strong>Save this place</strong> and it lands here.
          </p>
        </section>
      ) : (
        <div className="mt-5 columns-1 gap-5 md:columns-2 [&>section]:mb-5 [&>section]:break-inside-avoid">
          {saved.map((p) => {
            const weekend = findCountry(p.countryCode)?.weekend ?? [0, 6];
            const status = statusNow(p.tz, now, weekend, p.workStart, p.workEnd);
            const holidayData = holidayByCountry[p.countryCode];
            const todayHoliday = holidayData?.holidays.find(
              (h) => h.date === todayStrIn(p.tz, now),
            );
            return (
              <section key={p.id} className="card stub p-5">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openPlace(p)}
                    className="text-left cursor-pointer"
                  >
                    <p className="kicker" style={{ color: "var(--accent)" }}>
                      {p.label ? `${p.label}, ` : ""}
                      {p.countryName}
                    </p>
                    <h3 className="font-serif-d text-3xl font-black leading-none mt-1 underline decoration-dotted underline-offset-4">
                      {p.cityName}
                    </h3>
                  </button>
                  <Button size="small" onClick={() => remove(p.id)}>
                    Remove
                  </Button>
                </div>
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
                  {!holidayData
                    ? "Holiday check…"
                    : holidayData.error
                      ? "Holiday data not available."
                      : todayHoliday
                        ? `Holiday today: ${todayHoliday.name}.`
                        : "No holiday today."}
                </p>
                <label className="flex items-center gap-2 mt-3 cursor-pointer">
                  <input autoComplete="off"
                    type="checkbox"
                    checked={groupIds.includes(p.id)}
                    disabled={!groupIds.includes(p.id) && groupFull}
                    onChange={() => toggleGroup(p.id)}
                    className="h-4 w-4"
                  />
                  <span className="kicker">In group call</span>
                </label>
                {renamingId === p.id ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Input
                      autoComplete="off"
                      name="saved-place-name"
                      placeholder="Name, e.g. Sara"
                      value={renameText}
                      maxLength={80}
                      onChange={(e) => setRenameText(e.target.value)}
                      onPressEnter={() => renamePlace(p.id)}
                      style={{ width: 200 }}
                    />
                    <Button size="small" type="primary" onClick={() => renamePlace(p.id)}>
                      Save name
                    </Button>
                    <Button size="small" onClick={() => setRenamingId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="small"
                    className="calendar-btn mt-3"
                    onClick={() => {
                      setRenamingId(p.id);
                      setRenameText(p.label);
                    }}
                  >
                    {p.label ? "Rename" : "Add a name"}
                  </Button>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* group call time */}
      <section className={`card p-5 sm:p-6 ${saved.length === 0 ? "mt-5" : ""}`}>
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Meeting ground, up to four places
        </p>
        <h3 className="font-serif-d text-3xl font-black mt-1">Group call time</h3>

        <div className="flex flex-wrap items-center gap-3 mt-3">
          <span className="kicker w-[190px] shrink-0">Add a place</span>
          <Select
            showSearch
            placeholder="Country"
            value={adhocCountry || undefined}
            options={COUNTRIES.map((ct) => ({ value: ct.code, label: ct.name }))}
            filterOption={(input, opt) =>
              (opt?.label ?? "").toLowerCase().includes(input.toLowerCase())
            }
            onChange={(v) => {
              setAdhocCountry(v);
              setAdhocCity("");
            }}
            style={{ width: 200 }}
            disabled={groupFull}
          />
          <Select
            showSearch
            placeholder="City"
            value={adhocCity || undefined}
            disabled={!adhocCountry || groupFull}
            options={(findCountry(adhocCountry)?.cities ?? []).map((ci) => ({
              value: ci.name,
              label: ci.name,
            }))}
            onChange={setAdhocCity}
            style={{ width: 180 }}
          />
          <Button
            className="group-add-btn"
            onClick={addAdhoc}
            disabled={!adhocCity || groupFull}
          >
            Add
          </Button>
          {groupFull ? (
            <span className="text-sm opacity-70">Four places picked.</span>
          ) : (
            !adhocCity && (
              <span className="text-sm opacity-70">Pick a country and city.</span>
            )
          )}
        </div>

        {groupPlaces.length === 0 ? (
          <p className="mt-4">Tick saved places above, or add places here.</p>
        ) : (
          <>
            <ul className="mt-3 [&>li]:border-b [&>li]:border-dashed [&>li]:[border-color:var(--rule)] [&>li:last-child]:border-b-0">
              <HoursRow
                name={visitor.name}
                tz={visitorTz}
                now={now}
                hourCycle={hourCycle}
                weekend={visitorCountry?.weekend ?? [0, 6]}
                hours={visitorHours}
                startOptions={startHourOptions}
                endOptions={endHourOptions}
                onChange={(patch) => applyHours(visitorKey, visitorHours, patch)}
              />
              {groupPlaces.map((p, i) => (
                <HoursRow
                  key={p.id}
                  name={
                    p.label
                      ? `${p.label}, ${p.cityName}, ${p.countryName}`
                      : `${p.cityName}, ${p.countryName}`
                  }
                  tz={p.tz}
                  now={now}
                  hourCycle={hourCycle}
                  weekend={findCountry(p.countryCode)?.weekend ?? [0, 6]}
                  hours={placeHours[i]}
                  startOptions={startHourOptions}
                  endOptions={endHourOptions}
                  onChange={(patch) => applyHours(p.id, placeHours[i], patch, p)}
                  onRemove={() => {
                    if (saved.some((x) => x.id === p.id)) {
                      toggleGroup(p.id);
                    } else {
                      setAdhoc((list) => list.filter((x) => x.id !== p.id));
                      setHoursEdit((prev) => {
                        const { [p.id]: _gone, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                />
              ))}
            </ul>
            <p className="mt-4 text-sm">
              Today, your day half hour by half hour. Filled blocks: working
              hours for you and{" "}
              {people.map((person) => person.name).join(", ")} at once.
            </p>
            <div className="card-dashed mt-3 p-3">
              <div
                className="grid gap-[2px]"
                role="img"
                aria-label="Group call chart for today in your time. Filled blocks show when everyone is in working hours."
                style={{ gridTemplateColumns: "repeat(48, minmax(0, 1fr))" }}
              >
                {strip.map((s, i) => {
                  const activeNames = [visitor, ...people]
                    .filter((_, personIndex) => s.okSegments[personIndex])
                    .map((person) => person.name);
                  return (
                  <AlmanacTooltip
                    key={i}
                    title={
                      <>
                        <strong>
                          {formatShort(visitorTz, s.startUtc, hourCycle)} to{" "}
                          {formatTime(visitorTz, new Date(s.startUtc.getTime() + 30 * 60000), hourCycle)} your time
                        </strong>
                        <span className="block">
                          {s.fill >= 1
                            ? "Everyone is in working hours."
                            : s.fill > 0 && s.exactStart && s.exactEnd
                              ? `Everyone overlaps ${formatTime(visitorTz, s.exactStart, hourCycle)} to ${formatTime(visitorTz, s.exactEnd, hourCycle)} your time.`
                              : activeNames.length > 0
                                ? `In working hours: ${activeNames.join(", ")}.`
                                : "Outside working overlap."}
                        </span>
                      </>
                    }
                  >
                  <div
                    aria-hidden="true"
                    style={{
                      height: 26,
                      background:
                        s.fill >= 1
                          ? "var(--accent)"
                          : s.fill > 0
                            ? `linear-gradient(to right, var(--accent) ${Math.round(s.fill * 100)}%, transparent ${Math.round(s.fill * 100)}%)`
                            : "transparent",
                      border: "1px solid var(--box-border)",
                    }}
                  />
                  </AlmanacTooltip>
                  );
                })}
              </div>
              <div className="flex justify-between font-mono-d text-xs mt-1 opacity-70">
                <span>{hourLabel(0, hourCycle)}</span>
                <span>{hourLabel(6, hourCycle)}</span>
                <span>{hourLabel(12, hourCycle)}</span>
                <span>{hourLabel(18, hourCycle)}</span>
                <span>{hourLabel(24, hourCycle)}</span>
              </div>
              {ranges.length === 0 && (
                <div
                  className="mt-3 px-3 py-2 text-sm"
                  style={{
                    background: "var(--accent-soft)",
                    border: "1.5px solid var(--accent)",
                  }}
                >
                  {noOverlapLines.map((line) => (
                    <p key={line} className="leading-snug">
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </div>
            {ranges.length > 0 && (
              <ul className="mt-4 space-y-2">
                {ranges.map((r) => (
                  <li key={r.start.toISOString()} className="font-mono-d text-sm">
                    {formatShort(visitorTz, r.start, hourCycle)}–
                    {formatClock(visitorTz, r.end, hourCycle)} your time
                    {people.map((person) => (
                      <span key={person.name} className="block opacity-80">
                        {person.name}: {formatShort(person.tz, r.start, hourCycle)}–
                        {formatClock(person.tz, r.end, hourCycle)}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
