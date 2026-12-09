"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import EntryForm from "@/components/EntryForm";
import HourCycleToggle from "@/components/HourCycleToggle";
import Loader from "@/components/Loader";
import Results from "@/components/Results";
import { AppDispatch, RootState, showResults } from "@/lib/store";

export default function Home() {
  const dispatch = useDispatch<AppDispatch>();
  const place = useSelector((s: RootState) => s.place);

  useEffect(() => {
    if (place.phase === "loading") {
      const t = setTimeout(() => dispatch(showResults()), 1900);
      return () => clearTimeout(t);
    }
  }, [place.phase, dispatch]);

  return (
    <main className="min-h-screen px-4 py-8 sm:px-8">
      <header className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-3 pb-2">
          <span className="kicker">Est. for people who work across clocks</span>
          <div className="flex items-center gap-4">
            <span className="kicker hidden sm:block">Vol. 1 — The World Atlas</span>
            <HourCycleToggle />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4 sm:gap-5">
          <div
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full ring-1 ring-black/15 sm:h-24 sm:w-24"
            role="img"
            aria-label="Globe At Once logo"
          >
            <div className="logo-globe-strip" aria-hidden="true">
              <div className="logo-globe-face" />
              <div className="logo-globe-face" />
            </div>
            <div className="logo-globe-shade" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-serif-d font-black leading-none text-5xl sm:text-7xl tracking-tight">
              Globe<span style={{ color: "var(--accent)" }}> At Once</span>
            </h1>
            <p className="font-serif-d italic text-lg sm:text-xl mt-2">
              Before you message them, know their time.
            </p>
          </div>
        </div>
        <div className="rule-double mt-4" />
      </header>

      <div className="mt-10">
        {place.phase === "entry" && (
          <>
            <p className="mx-auto max-w-xl text-center mb-8">
              Pick a country and city — see their time, date, holidays and money in one glance.
            </p>
            <EntryForm />
          </>
        )}
        {place.phase === "loading" && (
          <Loader city={place.cityName} country={place.countryName} />
        )}
        {place.phase === "results" && <Results />}
      </div>

      <footer className="mx-auto max-w-5xl mt-14">
        <div className="rule-double pt-3 flex flex-wrap justify-between gap-2">
          <span className="kicker">Times: IANA zone data in your browser</span>
          <span className="kicker">Holidays: Nager.Date</span>
          <span className="kicker">Country facts: built-in almanac</span>
        </div>
      </footer>
    </main>
  );
}
