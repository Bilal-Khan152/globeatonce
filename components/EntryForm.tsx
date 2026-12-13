"use client";

import { useMemo, useRef, useState } from "react";
import { Select, Input, Button } from "antd";
import { useDispatch } from "react-redux";
import { COUNTRIES, findCountry } from "@/lib/data";
import { setPlaces, AppDispatch } from "@/lib/store";

const MAX_PLACES = 6;

interface Row {
  id: number;
  countryCode: string;
  cityName: string;
  label: string;
}

export default function EntryForm() {
  const dispatch = useDispatch<AppDispatch>();
  const nextId = useRef(1);
  const [rows, setRows] = useState<Row[]>([
    { id: 0, countryCode: "", cityName: "", label: "" },
  ]);
  const [touched, setTouched] = useState(false);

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
      { id: nextId.current++, countryCode: "", cityName: "", label: "" },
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
        label: row.label.trim(),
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
      const key = `${p.countryCode}|${p.cityName}|${p.label.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    dispatch(setPlaces(unique));
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="card stub p-6 sm:p-7">
        <p className="kicker mb-2" style={{ color: "var(--accent)" }}>
          Entry № 1 — who are we checking on?
        </p>
        <h2 className="font-serif-d text-3xl font-black leading-tight">
          Pick places. Compare clocks.
          <br />
          <em className="font-semibold">One, or up to six.</em>
        </h2>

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
                    placeholder="Pick a country — start typing"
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

                <div>
                  <label
                    className="kicker block mb-2"
                    htmlFor={`entry-label-${row.id}`}
                  >
                    Name — optional, just a label
                  </label>
                  <Input
                    autoComplete="off"
                    name="place-label"
                    id={`entry-label-${row.id}`}
                    placeholder="e.g. Sara in London — only you see this"
                    value={row.label}
                    onChange={(e) => patchRow(row.id, { label: e.target.value })}
                  />
                </div>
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
                ? "Six places picked — that is the limit."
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
            {rows.length > 1 ? "COMPARE PLACES →" : "READ THE PAGE →"}
          </Button>
          <p className="text-center text-sm opacity-70">
            No account. Nothing leaves your browser except two public data lookups.
          </p>
        </div>
      </div>
    </div>
  );
}
