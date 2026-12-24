"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Select, Button } from "antd";
import { useDispatch } from "react-redux";
import { COUNTRIES, findCountry } from "@/lib/data";
import { SavedPlace, loadSaved } from "@/lib/pro";
import { setPlaces, AppDispatch } from "@/lib/store";
import { trackEvent } from "@/lib/analytics";
import AlmanacTooltip from "@/components/AlmanacTooltip";

const CITY_LIST_INFO =
  "We list main cities for each time zone, not every city. If your city is not here, pick a main city near it in the same time zone. The time will be the same.";

const MAX_PLACES = 6;

interface Row {
  id: number;
  countryCode: string;
  cityName: string;
}

export default function EntryForm() {
  const dispatch = useDispatch<AppDispatch>();
  const nextId = useRef(1);
  const [rows, setRows] = useState<Row[]>([
    { id: 0, countryCode: "", cityName: "" },
  ]);
  const [touched, setTouched] = useState(false);
  // Country + city dropdowns stay collapsed behind a small link.
  // Search a city is the main field for every place.
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  // Touch screens fire hover before tap, which would toggle the info
  // tooltip straight back off. On those, tap (click) alone controls it.
  const [touchOnly, setTouchOnly] = useState(false);
  useEffect(() => {
    setTouchOnly(window.matchMedia("(hover: none)").matches);
  }, []);
  useEffect(() => {
    try {
      localStorage.removeItem("globeatonce:recentPlaces");
    } catch {
      // Storage unavailable. Nothing else to clear.
    }
    setSaved(loadSaved());
  }, []);

  // One searchable city field across every country, labelled with the
  // country and time zone so same-name cities stay apart.
  const citySearchOptions = useMemo(
    () =>
      COUNTRIES.flatMap((ct) =>
        ct.cities.map((ci) => ({
          value: `${ct.code}|${ci.name}`,
          label: `${ci.name}, ${ct.name} · ${ci.tz.replace(/_/g, " ")}`,
          search: `${ci.name} ${ct.name}`.toLowerCase(),
        })),
      ),
    [],
  );

  const countryOptions = useMemo(
    () =>
      COUNTRIES.map((ct) => ({
        value: ct.code,
        label: ct.name,
        search: ct.name.toLowerCase(),
      })),
    [],
  );

  const patchRow = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addRow = () => {
    if (rows.length >= MAX_PLACES) return;
    setRows((rs) => [
      ...rs,
      { id: nextId.current++, countryCode: "", cityName: "" },
    ]);
  };

  const removeRow = (id: number) =>
    setRows((rs) => (rs.length <= 1 ? rs : rs.filter((r) => r.id !== id)));

  const submit = () => {
    setTouched(true);
    const places = [];
    for (const row of rows) {
      const country = row.countryCode ? findCountry(row.countryCode) : undefined;
      const city = country?.cities.find((x) => x.name === row.cityName);
      if (!country || !city) return;
      places.push({
        label: "",
        countryCode: country.code,
        countryName: country.name,
        cityName: city.name,
        tz: city.tz,
        workStart: country.workStart,
        workEnd: country.workEnd,
      });
    }
    // Exact duplicates collapse — one unique place keeps the single flow.
    const seen = new Set<string>();
    const unique = places.filter((p) => {
      const key = `${p.countryCode}|${p.cityName}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    trackEvent("place_checked", { places: unique.length });
    dispatch(setPlaces(unique));
  };

  const openPlace = (p: {
    countryCode: string;
    countryName: string;
    cityName: string;
    tz: string;
    workStart: number;
    workEnd: number;
  }) => {
    const place = { label: "", ...p };
    dispatch(setPlaces([place]));
  };

  const pickFromSearch = (rowId: number, value: string) => {
    const [code, cityName] = value.split("|");
    const country = findCountry(code);
    const city = country?.cities.find((x) => x.name === cityName);
    if (!country || !city) return;
    // Fill this place row only. The country-first path below stays
    // exactly as it was, and shows the pick.
    patchRow(rowId, { countryCode: code, cityName });
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="card stub p-6 sm:p-7">
        <p className="kicker mb-2" style={{ color: "var(--accent)" }}>
          Entry № 1 · Who are we checking on?
        </p>
        <h2 className="font-serif-d text-3xl font-black leading-tight">
          Pick places. Compare clocks.
          <br />
          <em className="font-semibold">One, or up to six.</em>
        </h2>

        {saved.length > 0 && (
          <div className="mt-5">
            <>
                <p className="kicker mb-2 opacity-70">Saved places</p>
                <ul className="flex flex-wrap gap-2">
                  {saved.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => openPlace(p)}
                        className="cursor-pointer border px-3 py-1.5 text-sm font-semibold"
                        style={{ borderColor: "var(--ink)", background: "var(--paper-card)", boxShadow: "2px 2px 0 var(--shadow)" }}
                      >
                        {p.label ? `${p.label}, ` : ""}{p.cityName}, {p.countryName}
                      </button>
                    </li>
                  ))}
                </ul>
            </>
          </div>
        )}

        <div className="mt-5 space-y-5">
          {rows.map((row, index) => {
            const country = row.countryCode
              ? findCountry(row.countryCode)
              : undefined;
            const cityOptions = country
              ? country.cities.map((ci) => ({ value: ci.name, label: ci.name }))
              : [];
            return (
              <div
                key={row.id}
                className={
                  index > 0
                    ? "border-t border-dashed pt-5 space-y-4"
                    : "space-y-4"
                }
                style={index > 0 ? { borderColor: "var(--rule)" } : undefined}
              >
                {rows.length > 1 && (
                  <div className="flex items-center justify-between">
                    <span className="kicker" style={{ color: "var(--accent)" }}>
                      Place {index + 1}
                    </span>
                    <Button size="small" onClick={() => removeRow(row.id)}>
                      Remove
                    </Button>
                  </div>
                )}
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <label
                      className="kicker"
                      htmlFor={`entry-city-search-${row.id}`}
                    >
                      Search a city
                    </label>
                    <AlmanacTooltip
                      title={CITY_LIST_INFO}
                      trigger={touchOnly ? ["click"] : ["hover", "focus", "click"]}
                    >
                      <button
                        type="button"
                        aria-label="Why some cities are not listed"
                        className="city-info-btn"
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          aria-hidden
                        >
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="11" x2="12" y2="16" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                      </button>
                    </AlmanacTooltip>
                  </div>
                  <Select
                    id={`entry-city-search-${row.id}`}
                    className="w-full"
                    showSearch
                    allowClear
                    placeholder="Start typing a city, for example London"
                    notFoundContent={
                      <div className="city-search-empty">
                        No city found. Try a main city near it. Same time
                        zone means same time.
                      </div>
                    }
                    value={
                      row.countryCode && row.cityName
                        ? `${row.countryCode}|${row.cityName}`
                        : undefined
                    }
                    options={citySearchOptions}
                    filterOption={(input, opt) =>
                      (opt?.search ?? "").includes(input.toLowerCase())
                    }
                    onChange={(v?: string) => {
                      if (v) pickFromSearch(row.id, v);
                      else patchRow(row.id, { countryCode: "", cityName: "" });
                    }}
                  />
                  {touched && (!row.countryCode || !row.cityName) && (
                    <p className="mt-1 text-sm" style={{ color: "var(--accent)" }}>
                      Pick a city.
                    </p>
                  )}
                  <button
                    type="button"
                    aria-expanded={!!expanded[row.id]}
                    onClick={() =>
                      setExpanded((e) => ({ ...e, [row.id]: !e[row.id] }))
                    }
                    className="mt-1 cursor-pointer text-sm font-semibold underline decoration-dotted underline-offset-4"
                    style={{ color: "var(--accent)" }}
                  >
                    {expanded[row.id]
                      ? "Hide country pick"
                      : "Pick by country instead"}
                  </button>
                </div>

                {expanded[row.id] && (
                <>
                <div>
                  <label
                    className="kicker block mb-2"
                    htmlFor={`entry-place-a-${row.id}`}
                  >
                    Country
                  </label>
                  <Select
                    id={`entry-place-a-${row.id}`}
                    className="w-full"
                    showSearch
                    placeholder="Pick a country, start typing"
                    value={row.countryCode || undefined}
                    options={countryOptions}
                    filterOption={(input, opt) =>
                      (opt?.search ?? "").includes(input.toLowerCase())
                    }
                    onChange={(v) =>
                      patchRow(row.id, { countryCode: v, cityName: "" })
                    }
                  />
                  {touched && !row.countryCode && (
                    <p className="mt-1 text-sm" style={{ color: "var(--accent)" }}>
                      A country is needed.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    className="kicker block mb-2"
                    htmlFor={`entry-place-b-${row.id}`}
                  >
                    City
                  </label>
                  <Select
                    id={`entry-place-b-${row.id}`}
                    className="w-full"
                    showSearch
                    placeholder={country ? "Pick the city" : "Pick a country first"}
                    disabled={!country}
                    value={row.cityName || undefined}
                    options={cityOptions}
                    onChange={(v) => patchRow(row.id, { cityName: v })}
                  />
                  {country && country.cities.length > 1 && (
                    <p className="mt-1 text-sm opacity-70">
                      This country spans more than one clock, so the city matters.
                    </p>
                  )}
                  {touched && country && !row.cityName && (
                    <p className="mt-1 text-sm" style={{ color: "var(--accent)" }}>
                      A city is needed.
                    </p>
                  )}
                </div>
                </>
                )}

              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="calendar-btn"
              onClick={addRow}
              disabled={rows.length >= MAX_PLACES}
            >
              + Add another place
            </Button>
            <span className="text-sm opacity-70">
              {rows.length >= MAX_PLACES
                ? "Six places picked. That is the limit."
                : `${rows.length} of ${MAX_PLACES} places`}
            </span>
          </div>

          <Button
            type="primary"
            size="large"
            block
            onClick={submit}
            style={{
              height: 54,
              fontWeight: 700,
              letterSpacing: "0.04em",
              boxShadow: "4px 4px 0 var(--shadow)",
            }}
          >
            {rows.length > 1 ? "COMPARE PLACES →" : "SEE PLACE DETAILS →"}
          </Button>
          <p className="text-center text-sm opacity-70">
            No account needed.
          </p>
        </div>
      </div>
    </div>
  );
}
