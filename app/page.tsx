"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Comparison from "@/components/Comparison";
import EntryForm from "@/components/EntryForm";
import HourCycleToggle from "@/components/HourCycleToggle";
import Loader from "@/components/Loader";
import Results from "@/components/Results";
import SavedPlaces from "@/components/SavedPlaces";
import ThemeToggle from "@/components/ThemeToggle";
import YourPlaceLine from "@/components/YourPlaceLine";
import { ENTRY_PAIR_LINKS } from "@/lib/seo-pairs";
import {
  SAVED_EVENT,
  loadSaved,
  parseMultiShareSearch,
  parseShareSearch,
} from "@/lib/pro";
import {
  AppDispatch,
  RootState,
  backToEntry,
  initYourPlace,
  setPlace,
  setPlaces,
  setSessionYourPlace,
  showResults,
  showSaved,
} from "@/lib/store";

export default function Home() {
  const dispatch = useDispatch<AppDispatch>();
  const place = useSelector((s: RootState) => s.place);
  const [savedCount, setSavedCount] = useState(0);
  const shareChecked = useRef(false);

  // Your place first (manual choice wins, else browser), then a share
  // link (?c=US&city=New+York&label=…) opens straight into results. A
  // link carrying the sender's your-place (yc/ycity) applies it for this
  // session only — the receiver's saved choice is never overwritten.
  useEffect(() => {
    if (shareChecked.current) return;
    shareChecked.current = true;
    dispatch(initYourPlace());
    const multi = parseMultiShareSearch(window.location.search);
    if (multi) {
      if (multi.yourPlace) dispatch(setSessionYourPlace(multi.yourPlace));
      dispatch(setPlaces(multi.places));
      return;
    }
    const shared = parseShareSearch(window.location.search);
    if (shared) {
      if (shared.yourPlace) dispatch(setSessionYourPlace(shared.yourPlace));
      dispatch(setPlace(shared));
    }
  }, [dispatch]);

  useEffect(() => {
    const refresh = () => setSavedCount(loadSaved().length);
    refresh();
    window.addEventListener(SAVED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SAVED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [place.phase]);

  useEffect(() => {
    if (place.phase === "loading") {
      const t = setTimeout(() => dispatch(showResults()), 1900);
      return () => clearTimeout(t);
    }
  }, [place.phase, dispatch]);

  const compact = place.phase !== "entry";
  return (
    <main className="min-h-screen px-4 py-5 sm:px-8">
      <header className="mx-auto max-w-[80rem] border-b-2 pb-4" style={{ borderColor: "var(--ink)" }}>
        <div className="flex items-center justify-end gap-3 pb-2 sm:justify-between">
          <span className="kicker hidden sm:block">Est. for people who work across clocks</span>
          <div className="flex items-center gap-4">
            <span className="kicker hidden sm:block">Vol. 1 — The World Atlas</span>
            <button
              type="button"
              onClick={() => dispatch(showSaved())}
              className="font-mono-d cursor-pointer select-none whitespace-nowrap border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors duration-150 ease-out"
              style={{
                borderColor: "var(--ink)",
                background: "var(--paper-card)",
                color: "var(--accent)",
                boxShadow: "2px 2px 0 var(--shadow)",
              }}
            >
              Saved places{savedCount > 0 ? ` (${savedCount})` : ""}
            </button>
            <HourCycleToggle />
            <ThemeToggle />
          </div>
        </div>
        <button
          type="button"
          onClick={() => dispatch(backToEntry())}
          aria-label="Globe At Once — back to start"
          title="Back to start"
          className={`${compact ? "mt-3" : "mt-4"} flex cursor-pointer items-center gap-3 text-left sm:gap-4`}
        >
          <div
            className={`relative shrink-0 overflow-hidden rounded-full ${compact ? "h-10 w-10" : "h-20 w-20 sm:h-24 sm:w-24"}`}
            style={{ boxShadow: "0 0 0 1px var(--rule)" }}
            aria-hidden="true"
          >
            <div className="logo-globe-strip" aria-hidden="true">
              <div className="logo-globe-face" />
              <div className="logo-globe-face" />
            </div>
            <div className="logo-globe-shade" aria-hidden="true" />
          </div>
          <div>
            <h1 className={`font-serif-d font-bold leading-none tracking-tight ${compact ? "text-[28px]" : "text-5xl sm:text-7xl"}`}>
              Globe<span style={{ color: "var(--accent)" }}> At Once</span>
            </h1>
            {!compact && (
              <p className="font-serif-d italic text-lg sm:text-xl mt-2">
                Before you message them, know their time.
              </p>
            )}
          </div>
        </button>
      </header>

      <div className={compact ? "mt-5" : "mt-7"}>
        {place.phase === "entry" && (
          <>
            <p className="mx-auto max-w-xl text-center mb-5">
              Pick places — see their time, date, holidays and money in one glance.
            </p>
            <YourPlaceLine />
            <EntryForm />
            <nav aria-label="Popular time differences" className="mx-auto mt-8 max-w-2xl text-center">
              <p className="kicker" style={{ color: "var(--accent)" }}>Popular time differences</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {ENTRY_PAIR_LINKS.map((r) => (
                  <li key={r.slug}>
                    <a
                      href={`/${r.slug}`}
                      className="inline-block border px-3 py-1.5 text-sm font-semibold"
                      style={{ borderColor: "var(--ink)", background: "var(--paper-card)", boxShadow: "2px 2px 0 var(--shadow)" }}
                    >
                      {r.from.city.name} to {r.to.city.name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}
        {place.phase === "loading" && (
          <Loader
            city={
              place.comparison.length > 1
                ? `${place.comparison.length} places`
                : place.cityName
            }
            country={place.comparison.length > 1 ? "the atlas" : place.countryName}
          />
        )}
        {place.phase === "results" && <Results />}
        {place.phase === "compare" && <Comparison />}
        {place.phase === "saved" && <SavedPlaces />}
      </div>

      <footer className="mx-auto max-w-[80rem] mt-8">
        <div className="flex flex-wrap justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
          <span className="kicker">Times: IANA zone data in your browser</span>
          <span className="kicker">Holidays: Nager.Date</span>
          <span className="kicker">Country facts: built-in almanac</span>
        </div>
      </footer>
    </main>
  );
}
