"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  appSearchForState,
  loadSaved,
  parseMultiShareSearch,
  parseShareSearch,
  sameYourPlace,
} from "@/lib/pro";
import {
  AppDispatch,
  RootState,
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
  const yourPlace = useSelector((s: RootState) => s.yourPlace);
  const [savedCount, setSavedCount] = useState(0);
  const [urlReady, setUrlReady] = useState(false);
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
    } else {
      const shared = parseShareSearch(window.location.search);
      if (shared) {
        if (shared.yourPlace) dispatch(setSessionYourPlace(shared.yourPlace));
        dispatch(setPlace(shared));
      }
    }
    setUrlReady(true);
  }, [dispatch]);

  // Keep the address bar in step with the screen: checking a new place
  // rewrites the params (replace, no reload, no extra history entries),
  // so a refresh stays on the place being viewed instead of returning
  // to the one an old link carried. Your-place rides along only when it
  // is a manual or session choice that differs from the browser
  // default, the same rule as the copy-link buttons.
  useEffect(() => {
    if (!urlReady) return;
    const carryYourPlace =
      (yourPlace.source === "manual" || yourPlace.source === "session") &&
      yourPlace.place &&
      !sameYourPlace(yourPlace.place, yourPlace.browserPlace)
        ? yourPlace.place
        : null;
    const desired = appSearchForState(place, carryYourPlace);
    if (desired !== window.location.search) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${desired}`,
      );
    }
  }, [urlReady, place, yourPlace]);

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
      // Slightly longer than the loader globe's 2.8s full turn, so the
      // whole rotation completes just before results appear.
      const t = setTimeout(() => dispatch(showResults()), 2900);
      return () => clearTimeout(t);
    }
  }, [place.phase, dispatch]);

  const compact = place.phase !== "entry";
  return (
    <main className="min-h-screen px-4 py-5 sm:px-8">
      <header className="mx-auto max-w-[80rem] border-b-2 pb-3" style={{ borderColor: "var(--ink)" }}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Link
            href="/"
            aria-label="Globe At Once home"
            title="Home"
            className="flex cursor-pointer items-center gap-3 text-left"
          >
            <span
              className="logo-globe-wrap relative block h-11 w-11 shrink-0 overflow-hidden rounded-full"
              style={{ boxShadow: "0 0 0 1px var(--rule)" }}
              aria-hidden="true"
            >
              <span className="logo-globe-strip" aria-hidden="true">
                <span className="logo-globe-face" />
                <span className="logo-globe-face" />
              </span>
              <span className="logo-globe-shade" aria-hidden="true" />
            </span>
            <span className="font-serif-d text-3xl font-bold leading-none tracking-tight">
              Globe<span style={{ color: "var(--accent)" }}> At Once</span>
            </span>
          </Link>
          <span className="kicker hidden xl:block">Vol. 1 · The World Atlas</span>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="font-mono-d whitespace-nowrap border px-3 py-1.5 text-xs font-bold uppercase tracking-wider"
              style={{
                borderColor: "var(--ink)",
                background: "var(--paper-card)",
                color: "var(--accent)",
                boxShadow: "2px 2px 0 var(--shadow)",
              }}
            >
              Home
            </Link>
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
      </header>

      <div className={compact ? "mt-5" : "mt-7"}>
        {place.phase === "entry" && (
          <>
            <p className="font-serif-d mx-auto mb-2 text-center text-2xl italic">
              Before you message them, know their time.
            </p>
            <p className="mx-auto max-w-xl text-center mb-5">
              Pick places. See their time, date, holidays and money in one glance.
            </p>
            <YourPlaceLine />
            <EntryForm />
            <nav aria-label="Popular time differences" className="mx-auto mt-8 max-w-2xl text-center">
              <p className="kicker" style={{ color: "var(--accent)" }}>Popular time differences</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {ENTRY_PAIR_LINKS.map((r) => (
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
          <span className="kicker">Globe At Once</span>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/" className="kicker underline">
              Home
            </Link>
            <Link href="/privacy" className="kicker underline">
              Privacy
            </Link>
            <a
              href="https://muhammad-bilal-engineer.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="kicker underline"
            >
              Made by Muhammad Bilal
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
