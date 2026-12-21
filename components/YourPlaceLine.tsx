"use client";

import { useMemo, useState } from "react";
import { Button, Select } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { COUNTRIES, findCountry } from "@/lib/data";
import { makeYourPlace } from "@/lib/pro";
import {
  AppDispatch,
  RootState,
  resetYourPlace,
  setManualYourPlace,
} from "@/lib/store";

/**
 * Compact "Your place" line on the entry screen: the visitor's own side
 * of the comparison, visible at a glance, changeable behind Change.
 * Collapsed by default so the entry screen stays clean.
 */
export default function YourPlaceLine() {
  const dispatch = useDispatch<AppDispatch>();
  const { place, source, ready } = useSelector(
    (s: RootState) => s.yourPlace,
  );
  const [open, setOpen] = useState(false);
  const [draftCountry, setDraftCountry] = useState("");
  const [draftCity, setDraftCity] = useState("");

  const countryOptions = useMemo(
    () =>
      COUNTRIES.map((ct) => ({
        value: ct.code,
        label: ct.name,
        search: ct.name.toLowerCase(),
      })),
    [],
  );
  const draft = draftCountry ? findCountry(draftCountry) : undefined;
  const cityOptions = useMemo(
    () =>
      draft ? draft.cities.map((ci) => ({ value: ci.name, label: ci.name })) : [],
    [draft],
  );

  const toggle = () => {
    if (!open) {
      setDraftCountry(place?.countryCode ?? "");
      setDraftCity(place?.cityName ?? "");
    }
    setOpen((v) => !v);
  };

  const apply = (countryCode: string, cityName: string) => {
    const next = makeYourPlace(countryCode, cityName);
    if (next) dispatch(setManualYourPlace(next));
  };

  const line = !ready
    ? "from your browser"
    : place
      ? `${place.countryName} · ${place.cityName}${
          source === "browser"
            ? " (from your browser)"
            : source === "session"
              ? " (from the link)"
              : ""
        }`
      : "from your browser";

  return (
    <div className="mx-auto w-full max-w-2xl mb-4">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span className="kicker" style={{ color: "var(--accent)" }}>
          Your place
        </span>
        <span className="font-serif-d font-semibold">{line}</span>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="kicker cursor-pointer underline decoration-dotted underline-offset-4"
          style={{ color: "var(--accent)" }}
        >
          {open ? "Close" : "Change"}
        </button>
      </div>
      {source === "browser" && (
        <p className="mt-1 text-center text-xs opacity-70">
          Guessed from your browser time zone. The clock is right, the exact
          city may differ. Change it if needed.
        </p>
      )}

      {open && (
        <div className="card-dashed mt-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="kicker block mb-2" htmlFor="your-place-a">
                Your country
              </label>
              <Select
                id="your-place-a"
                className="w-full"
                showSearch
                placeholder="Pick a country, start typing"
                value={draftCountry || undefined}
                options={countryOptions}
                filterOption={(input, opt) =>
                  (opt?.search ?? "").includes(input.toLowerCase())
                }
                onChange={(v) => {
                  const country = findCountry(v);
                  const firstCity = country?.cities[0]?.name ?? "";
                  setDraftCountry(v);
                  setDraftCity(firstCity);
                  if (firstCity) apply(v, firstCity);
                }}
              />
            </div>
            <div>
              <label className="kicker block mb-2" htmlFor="your-place-b">
                Your city
              </label>
              <Select
                id="your-place-b"
                className="w-full"
                showSearch
                placeholder={draft ? "Pick the city" : "Pick a country first"}
                disabled={!draft}
                value={draftCity || undefined}
                options={cityOptions}
                onChange={(v) => {
                  setDraftCity(v);
                  apply(draftCountry, v);
                }}
              />
            </div>
          </div>
          {(source === "manual" || source === "session") && (
            <Button
              size="small"
              className="mt-3"
              onClick={() => {
                dispatch(resetYourPlace());
                setOpen(false);
              }}
            >
              Use my browser place
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
