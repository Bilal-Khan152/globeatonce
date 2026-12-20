"use client";

// Live ticking clocks for a city-pair SEO page. The server already rendered
// both times as plain text (that is what Google reads); this only keeps
// them moving after the page loads. Initial state is null so hydration
// matches the server HTML, then the first tick replaces the text.

import { useEffect, useState } from "react";
import { formatClock, formatDateLine } from "@/lib/time";

export default function PairClocks({
  fromTz,
  toTz,
  fromName,
  toName,
  initialFrom,
  initialTo,
  initialFromDate,
  initialToDate,
}: {
  fromTz: string;
  toTz: string;
  fromName: string;
  toName: string;
  initialFrom: string;
  initialTo: string;
  initialFromDate: string;
  initialToDate: string;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const cells = [
    {
      name: fromName,
      clock: now ? formatClock(fromTz, now, "h12") : initialFrom,
      date: now ? formatDateLine(fromTz, now) : initialFromDate,
    },
    {
      name: toName,
      clock: now ? formatClock(toTz, now, "h12") : initialTo,
      date: now ? formatDateLine(toTz, now) : initialToDate,
    },
  ];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {cells.map((c) => (
        <div key={c.name} className="card p-5 sm:p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>
            {c.name}
          </p>
          <p className="font-mono-d mt-2 text-4xl font-bold leading-none sm:text-5xl">
            {c.clock}
          </p>
          <p className="mt-2 text-sm opacity-80">{c.date}</p>
        </div>
      ))}
    </div>
  );
}
