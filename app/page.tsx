"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import EntryForm from "@/components/EntryForm";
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
        <div className="flex items-baseline justify-between border-b-[3px] border-black pb-2">
          <span className="kicker">Est. for people who work across clocks</span>
          <span className="kicker hidden sm:block">Vol. 1 — The World Atlas</span>
        </div>
        <h1 className="font-serif-d font-black text-center leading-none mt-4 text-6xl sm:text-7xl tracking-tight">
          Globe<span style={{ color: "var(--accent)" }}> At Once</span>
        </h1>
        <p className="font-serif-d italic text-center text-lg sm:text-xl mt-2">
          Before you message them, know their time.
        </p>
        <div className="rule-double mt-4" />
      </header>

      <div className="mt-10">
        {place.phase === "entry" && (
          <>
            <p className="mx-auto max-w-xl text-center mb-8">
              You work with someone in another country. Is it morning there, or the middle of the
              night? Is tomorrow a holiday? Does their clock jump next month and move your weekly
              call? Pick their country and city — this page reads it all out for you.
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
