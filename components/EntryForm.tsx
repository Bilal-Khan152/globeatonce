"use client";

import { useMemo, useState } from "react";
import { Select, Input, Button } from "antd";
import { useDispatch } from "react-redux";
import { COUNTRIES, findCountry } from "@/lib/data";
import { setPlace, AppDispatch } from "@/lib/store";

export default function EntryForm() {
  const dispatch = useDispatch<AppDispatch>();
  const [countryCode, setCountryCode] = useState<string>("");
  const [cityName, setCityName] = useState<string>("");
  const [label, setLabel] = useState("");
  const [touched, setTouched] = useState(false);

  const country = countryCode ? findCountry(countryCode) : undefined;

  const countryOptions = useMemo(
    () =>
      COUNTRIES.map((ct) => ({
        value: ct.code,
        label: `${ct.name}`,
        search: ct.name.toLowerCase(),
      })),
    [],
  );
  const cityOptions = useMemo(
    () => (country ? country.cities.map((ci) => ({ value: ci.name, label: ci.name })) : []),
    [country],
  );

  const submit = () => {
    setTouched(true);
    if (!country || !cityName) return;
    const city = country.cities.find((x) => x.name === cityName)!;
    dispatch(
      setPlace({
        label: label.trim(),
        countryCode: country.code,
        countryName: country.name,
        cityName: city.name,
        tz: city.tz,
        workStart: country.workStart,
        workEnd: country.workEnd,
      }),
    );
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="card stub p-6 sm:p-7">
        <p className="kicker mb-2" style={{ color: "var(--accent)" }}>
          Entry № 1 — who are we checking on?
        </p>
        <h2 className="font-serif-d text-3xl font-black leading-tight">
          One country. One city.
          <br />
          <em className="font-semibold">That is all we ask.</em>
        </h2>

        <div className="mt-5 space-y-4">
          <div>
            <label className="kicker block mb-2" htmlFor="entry-place-a">
              Country
            </label>
            <Select
              id="entry-place-a"
              className="w-full"
              showSearch
              placeholder="Pick a country — start typing"
              value={countryCode || undefined}
              options={countryOptions}
              filterOption={(input, opt) =>
                (opt?.search ?? "").includes(input.toLowerCase())
              }
              onChange={(v) => {
                setCountryCode(v);
                setCityName("");
              }}
            />
            {touched && !countryCode && (
              <p className="mt-1 text-sm" style={{ color: "var(--accent)" }}>
                A country is needed.
              </p>
            )}
          </div>

          <div>
            <label className="kicker block mb-2" htmlFor="entry-place-b">
              City
            </label>
            <Select
              id="entry-place-b"
              className="w-full"
              showSearch
              placeholder={country ? "Pick the city" : "Pick a country first"}
              disabled={!country}
              value={cityName || undefined}
              options={cityOptions}
              onChange={(v) => setCityName(v)}
            />
            {country && country.cities.length > 1 && (
              <p className="mt-1 text-sm opacity-70">
                This country spans more than one clock, so the city matters.
              </p>
            )}
            {touched && country && !cityName && (
              <p className="mt-1 text-sm" style={{ color: "var(--accent)" }}>
                A city is needed.
              </p>
            )}
          </div>

          <div>
            <label className="kicker block mb-2" htmlFor="entry-label">
              Name — optional, just a label
            </label>
            <Input autoComplete="off" name="place-label"
              id="entry-label"
              placeholder="e.g. Sara in London — only you see this"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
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
            READ THE PAGE →
          </Button>
          <p className="text-center text-sm opacity-70">
            No account. Nothing leaves your browser except two public data lookups.
          </p>
        </div>
      </div>
    </div>
  );
}
