// City-pair SEO page: /lahore-to-new-york
//
// Server-rendered so the answer is real HTML text Google can read.
// Popular pairs are pre-rendered at build time; any other valid pair
// renders on first request and is cached (ISR, revalidated hourly — the
// gap only moves on clock-change days, and the clocks tick client-side).
// An unknown pair is a proper 404.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PairClocks from "@/components/PairClocks";
import { DAY_NAMES } from "@/lib/data";
import { HOLIDAYS_BACKUP } from "@/lib/holidays-backup";
import { normalizeHoliday, refineClockChange } from "@/lib/pro";
import {
  OG_IMAGE,
  OG_IMAGE_META,
  POPULAR_PAIR_SLUGS,
  SITE_URL,
  relatedPairs,
  resolvePairSlug,
  type CityPair,
  type PairCity,
} from "@/lib/seo-pairs";
import {
  callDayLabel,
  findCallWindows,
  formatCallInterval,
  formatClock,
  formatDateLine,
  formatOffset,
  hourLabel,
  nextClockChange,
  formatHMInZone,
  offsetMinutes,
  statusNow,
  zonedParts,
  zonedTimeToUtc,
} from "@/lib/time";

export const dynamicParams = true;
export const revalidate = 3600;

export function generateStaticParams() {
  return POPULAR_PAIR_SLUGS.map((pair) => ({ pair }));
}

function gapText(pair: CityPair, now: Date): { sentence: string; short: string } {
  const diffMin =
    offsetMinutes(pair.to.city.tz, now) - offsetMinutes(pair.from.city.tz, now);
  const from = pair.from.city.name;
  const to = pair.to.city.name;
  if (diffMin === 0) {
    return {
      sentence: `${from} and ${to} are on the same time right now.`,
      short: "same time",
    };
  }
  const abs = Math.abs(diffMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const amount =
    h === 0
      ? `${m} minutes`
      : m === 0
        ? `${h} ${h === 1 ? "hour" : "hours"}`
        : `${h} ${h === 1 ? "hour" : "hours"} ${m} minutes`;
  const ahead = diffMin > 0;
  return {
    sentence: `${to} is ${amount} ${ahead ? "ahead of" : "behind"} ${from} right now.`,
    short: `${amount} ${ahead ? "ahead" : "behind"}`,
  };
}

function weekendText(p: PairCity): string {
  // Saturday before Sunday reads naturally; other weekends keep week order.
  const order = [6, 0, 1, 2, 3, 4, 5];
  const days = [...p.country.weekend].sort(
    (a, b) => order.indexOf(a) - order.indexOf(b),
  );
  return days.map((d) => DAY_NAMES[d]).join(" and ");
}

/** Overlap windows from the same shared calculation as the app detail
 *  page, holidays on both sides included, so the two pages agree. */
function callWindows(
  pair: CityPair,
  now: Date,
  fromHolidays: ReadonlySet<string>,
  toHolidays: ReadonlySet<string>,
  ignoreDaysOff = false,
) {
  return findCallWindows(
    pair.to.city.tz,
    pair.from.city.tz,
    now,
    pair.to.country.weekend,
    pair.from.country.weekend,
    pair.to.country.workStart,
    pair.to.country.workEnd,
    pair.from.country.workStart,
    pair.from.country.workEnd,
    {
      targetHolidays: toHolidays,
      visitorHolidays: fromHolidays,
      ignoreDaysOff,
    },
  );
}

function windowText(pair: CityPair, w: { start: Date; end: Date }): string {
  return formatCallInterval(
    w,
    pair.from.city.tz,
    `${pair.from.city.name} time`,
    pair.to.city.tz,
    `in ${pair.to.city.name}`,
    "h12",
  );
}

interface NextHoliday {
  date: string;
  name: string;
}

/** Next public holiday for a country, server-side. Embedded backup for the
 *  10 countries Nager.Date lacks; otherwise Nager.Date with a day-long
 *  cache. Any failure returns null — the page says so, never invents. */
async function holidayList(
  p: PairCity,
  now: Date,
): Promise<NextHoliday[] | null> {
  const parts = zonedParts(p.city.tz, now);
  const backup = HOLIDAYS_BACKUP[p.country.code];
  let list: NextHoliday[] = [];
  if (backup && backup.length > 0) {
    list = backup;
  } else {
    const years = [parts.year, parts.year + 1];
    const fetched = await Promise.all(
      years.map(async (y) => {
        try {
          const r = await fetch(
            `https://date.nager.at/api/v3/PublicHolidays/${y}/${p.country.code}`,
            {
              next: { revalidate: 86400 },
              signal: AbortSignal.timeout(4000),
            },
          );
          if (!r.ok) return [];
          const data = (await r.json()) as NextHoliday[];
          return Array.isArray(data) ? data : [];
        } catch {
          return [];
        }
      }),
    );
    if (fetched.every((f) => f === null)) return null;
    list = fetched.flatMap((f) => f ?? []);
  }
  return list
    .map((h) => normalizeHoliday(p.country.code, h))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function localToday(p: PairCity, now: Date): string {
  const parts = zonedParts(p.city.tz, now);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

function holidayLine(
  p: PairCity,
  h: NextHoliday | null,
  unavailable: boolean,
): string {
  if (unavailable)
    return `Holidays in ${p.country.name}: not available right now, so today is not confirmed.`;
  if (!h) return `Next holiday in ${p.country.name}: none listed.`;
  const date = new Date(`${h.date}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Next holiday in ${p.country.name}: ${h.name}, ${date}.`;
}

function clockChangeLine(pair: CityPair, now: Date): string | null {
  const notes: string[] = [];
  for (const p of [pair.from, pair.to]) {
    const change = nextClockChange(p.city.tz, now);
    if (!change) continue;
    const refined = refineClockChange(p.city.tz, change);
    const date = formatDateLine(p.city.tz, refined.date);
    const direction =
      refined.afterOffset > refined.beforeOffset ? "forward" : "back";
    notes.push(
      `Clocks in ${p.city.name} go ${direction} on ${date} (${formatOffset(refined.beforeOffset)} to ${formatOffset(refined.afterOffset)}), so this gap changes then.`,
    );
  }
  return notes.length ? notes.join(" ") : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pair: string }>;
}): Promise<Metadata> {
  const { pair: raw } = await params;
  const pair = resolvePairSlug(raw);
  if (!pair) return { title: "Not found | Globe At Once" };
  const now = new Date();
  const gap = gapText(pair, now);
  const title = `${pair.from.city.name} to ${pair.to.city.name} Time Difference | Globe At Once`;
  const description = `${gap.sentence} What time is it in ${pair.to.city.name}? Live clocks, time zone converter, working hours, best time to call and public holidays for ${pair.from.city.name} and ${pair.to.city.name}.`;
  const url = `${SITE_URL}/${pair.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Globe At Once",
      images: [OG_IMAGE_META],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE] },
  };
}

export default async function PairPage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair: raw } = await params;
  const pair = resolvePairSlug(raw);
  if (!pair) notFound();

  const now = new Date();
  const gap = gapText(pair, now);
  const [fromHolidayList, toHolidayList] = await Promise.all([
    holidayList(pair.from, now),
    holidayList(pair.to, now),
  ]);
  const fromHolidays = fromHolidayList ?? [];
  const toHolidays = toHolidayList ?? [];
  const holidaysUnavailable = fromHolidayList === null || toHolidayList === null;
  const fromToday = localToday(pair.from, now);
  const toToday = localToday(pair.to, now);
  const fromHoliday = fromHolidays.find((h) => h.date >= fromToday) ?? null;
  const toHoliday = toHolidays.find((h) => h.date >= toToday) ?? null;
  const fromHolidayToday = fromHolidays.find((h) => h.date === fromToday) ?? null;
  const toHolidayToday = toHolidays.find((h) => h.date === toToday) ?? null;
  const clockNote = clockChangeLine(pair, now);
  const fromWeekend = pair.from.country.weekend.includes(
    zonedParts(pair.from.city.tz, now).weekday,
  );
  const toWeekend = pair.to.country.weekend.includes(
    zonedParts(pair.to.city.tz, now).weekday,
  );
  const search = callWindows(
    pair,
    now,
    new Set(fromHolidays.map((h) => h.date)),
    new Set(toHolidays.map((h) => h.date)),
  );
  const nextWindow = search.next;
  const nextDay = nextWindow
    ? callDayLabel(pair.from.city.tz, nextWindow.start, now)
    : null;
  const bestCallText = (() => {
    if (holidaysUnavailable) {
      return "Holiday data is not available right now, so the call window is not confirmed. Open the full page to check again.";
    }
    if (search.availableNow) {
      return `Available now: ${windowText(pair, search.availableNow)}.`;
    }
    if (nextWindow) {
      const past =
        search.pastToday.length > 0
          ? "Today's earlier overlap already ended. "
          : "";
      return `${past}Next overlap ${nextDay}: ${windowText(pair, nextWindow)}.`;
    }
    const reasons: string[] = [];
    if (fromWeekend && toWeekend) reasons.push("Weekend in both places today");
    else if (fromWeekend) reasons.push(`Weekend in ${pair.from.city.name} today`);
    else if (toWeekend) reasons.push(`Weekend in ${pair.to.city.name} today`);
    if (fromHolidayToday)
      reasons.push(`Public holiday in ${pair.from.city.name} today (${fromHolidayToday.name})`);
    if (toHolidayToday)
      reasons.push(`Public holiday in ${pair.to.city.name} today (${toHolidayToday.name})`);
    const workingDay = callWindows(pair, now, new Set(), new Set(), true);
    const shape = workingDay.today[0]
      ? windowText(pair, workingDay.today[0])
      : null;
    if (reasons.length) {
      const head = `${reasons.join(". ")}. No working overlap in the next 14 days.`;
      return shape
        ? `${head} On a working day, overlap is ${shape}.`
        : `${head} Their typical working hours do not overlap on working days either. Someone has to bend a little.`;
    }
    return `Typical working hours in ${pair.from.city.name} and ${pair.to.city.name} do not overlap. Someone has to bend a little.`;
  })();
  const related = relatedPairs(pair);
  const detailHref = (open: PairCity, other: PairCity) =>
    `/app?c=${open.country.code}&city=${encodeURIComponent(open.city.name)}&yc=${other.country.code}&ycity=${encodeURIComponent(other.city.name)}`;

  const side = (p: PairCity) => ({
    status: statusNow(
      p.city.tz,
      now,
      p.country.weekend,
      p.country.workStart,
      p.country.workEnd,
    ),
    weekend: weekendText(p),
    hours: `${hourLabel(p.country.workStart, "h12")} to ${hourLabel(p.country.workEnd, "h12")}`,
    offset: formatOffset(offsetMinutes(p.city.tz, now)),
  });
  const fromSide = side(pair.from);
  const toSide = side(pair.to);

  // Time zone converter rows: common hours in the from city, converted
  // with the real offsets for today, so each pair page carries its own
  // numbers instead of the same words with names swapped.
  const fromParts = zonedParts(pair.from.city.tz, now);
  const convertRows = [9, 12, 17].map((h) => {
    const utc = zonedTimeToUtc(
      pair.from.city.tz,
      fromParts.year,
      fromParts.month,
      fromParts.day,
      h,
      0,
    );
    return {
      from: formatHMInZone(pair.from.city.tz, utc, "h12"),
      to: formatHMInZone(pair.to.city.tz, utc, "h12"),
      toDate: formatDateLine(pair.to.city.tz, utc),
    };
  });

  const faqs = [
    {
      q: `What is the time difference between ${pair.from.city.name} and ${pair.to.city.name}?`,
      a: `${gap.sentence} ${pair.from.city.name}, ${pair.from.country.name} is ${fromSide.offset} and ${pair.to.city.name}, ${pair.to.country.name} is ${toSide.offset}.`,
    },
    {
      q: `What time is it in ${pair.to.city.name} right now?`,
      a: `The live clock at the top of this page shows the current time and date in ${pair.to.city.name}. Right now it is ${toSide.status.toLowerCase()} there, based on typical working hours of ${toSide.hours}.`,
    },
    {
      q: `What is the best time to call ${pair.to.city.name} from ${pair.from.city.name}?`,
      a: bestCallText,
    },
    {
      q: `What are the working hours in ${pair.from.city.name} and ${pair.to.city.name}?`,
      a: `Typical working hours are ${fromSide.hours} in ${pair.from.city.name} (weekend: ${fromSide.weekend}) and ${toSide.hours} in ${pair.to.city.name} (weekend: ${toSide.weekend}). Public holidays on both sides count in the call window above.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: `${pair.from.city.name} to ${pair.to.city.name} Time Difference`,
            item: `${SITE_URL}/${pair.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <main className="min-h-screen px-4 py-5 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-[80rem]">
        <header
          className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 pb-4"
          style={{ borderColor: "var(--ink)" }}
        >
          <Link href="/" aria-label="Globe At Once home" className="flex cursor-pointer items-center gap-3">
            <span
              className="logo-globe-wrap relative block h-10 w-10 shrink-0 overflow-hidden rounded-full"
              style={{ boxShadow: "0 0 0 1px var(--rule)" }}
              aria-hidden="true"
            >
              <span className="logo-globe-strip" aria-hidden="true">
                <span className="logo-globe-face" />
                <span className="logo-globe-face" />
              </span>
              <span className="logo-globe-shade" aria-hidden="true" />
            </span>
            <span className="font-serif-d text-3xl font-bold tracking-tight">
              Globe<span style={{ color: "var(--accent)" }}> At Once</span>
            </span>
          </Link>
          <span className="flex items-center gap-3">
            <span className="kicker hidden xl:block">Vol. 1 · The World Atlas</span>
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
          </span>
        </header>

        <div className="mt-5">
          <Link
            href="/app"
            className="inline-block border px-3 py-1.5 text-sm font-semibold"
            style={{
              borderColor: "var(--ink)",
              background: "var(--paper-card)",
              boxShadow: "2px 2px 0 var(--shadow)",
            }}
          >
            ← Back to Globe At Once
          </Link>
        </div>
        <nav aria-label="Breadcrumb" className="mt-5 text-sm">
          <Link href="/" className="underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">
            {pair.from.city.name} to {pair.to.city.name} time difference
          </span>
        </nav>
        <h1 className="font-serif-d mt-3 text-4xl font-bold leading-tight sm:text-5xl">
          {pair.from.city.name} to {pair.to.city.name} Time Difference
        </h1>
        <p className="mt-3 max-w-3xl text-lg sm:text-xl">
          {gap.sentence}{" "}
          {pair.from.city.name}, {pair.from.country.name} is {fromSide.offset};{" "}
          {pair.to.city.name}, {pair.to.country.name} is {toSide.offset}.
        </p>

        <div className="mt-6">
          <PairClocks
            fromTz={pair.from.city.tz}
            toTz={pair.to.city.tz}
            fromName={`${pair.from.city.name}, ${pair.from.country.name}`}
            toName={`${pair.to.city.name}, ${pair.to.country.name}`}
            initialFrom={formatClock(pair.from.city.tz, now, "h12")}
            initialTo={formatClock(pair.to.city.tz, now, "h12")}
            initialFromDate={formatDateLine(pair.from.city.tz, now)}
            initialToDate={formatDateLine(pair.to.city.tz, now)}
          />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {[
            { p: pair.from, s: fromSide, h: fromHoliday, unavailable: fromHolidayList === null },
            { p: pair.to, s: toSide, h: toHoliday, unavailable: toHolidayList === null },
          ].map(({ p, s, h, unavailable }) => (
            <section key={p.slug} className="card p-5 sm:p-6">
              <p className="kicker" style={{ color: "var(--accent)" }}>
                {p.city.name} right now
              </p>
              <h2 className="font-serif-d mt-1 text-2xl font-bold">{s.status}</h2>
              <p className="mt-2 text-sm leading-6">
                Weekend: {s.weekend}. Typical working hours: {s.hours}.
                Status is estimated from this schedule, not live presence.
              </p>
              <p className="mt-2 text-sm leading-6">
                {holidayLine(p, h, unavailable)}
              </p>
            </section>
          ))}

          <section className="card p-5 sm:p-6">
            <p className="kicker" style={{ color: "var(--accent)" }}>
              Find a call window
            </p>
            <h2 className="font-serif-d mt-1 text-2xl font-bold">
              {search.availableNow
                ? "Available now"
                : nextWindow
                  ? `Next overlap ${nextDay}`
                  : "No overlap"}
            </h2>
            <p className="mt-2 text-sm leading-6">{bestCallText}</p>
            {clockNote && <p className="mt-2 text-sm leading-6">{clockNote}</p>}
          </section>
        </div>

        <div className="card-dashed mt-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <p className="font-serif-d text-xl font-bold">
            Full page: holidays, money, future dates, group call.
          </p>
          <div className="flex flex-wrap gap-3">
            {[pair.from, pair.to].map((open) => (
              <Link
                key={open.slug}
                href={detailHref(open, open === pair.from ? pair.to : pair.from)}
                className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
                style={{
                  borderColor: "var(--ink)",
                  background: "var(--accent)",
                  color: "#fff",
                  boxShadow: "2px 2px 0 var(--shadow)",
                }}
              >
                Open {open.city.name} in detail
              </Link>
            ))}
          </div>
        </div>

        <section className="card mt-5 p-5 sm:p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>
            Time zone converter
          </p>
          <h2 className="font-serif-d mt-1 text-2xl font-bold">
            {pair.from.city.name} time in {pair.to.city.name}
          </h2>
          <ul className="mt-3 space-y-2 leading-7">
            {convertRows.map((r) => (
              <li key={r.from}>
                {r.from} in {pair.from.city.name} is {r.to} in{" "}
                {pair.to.city.name} ({r.toDate}).
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm leading-6">
            Converted with today&apos;s offsets, {fromSide.offset} for{" "}
            {pair.from.city.name} and {toSide.offset} for {pair.to.city.name}.
            {clockNote ? ` ${clockNote}` : ""}
          </p>
        </section>

        <h2 className="font-serif-d mt-10 text-3xl font-bold">
          {pair.from.city.name} and {pair.to.city.name}, answered
        </h2>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {faqs.map((f) => (
            <section key={f.q} className="card p-5 sm:p-6">
              <h3 className="font-serif-d text-xl font-bold">{f.q}</h3>
              <p className="mt-2 text-sm leading-6">{f.a}</p>
            </section>
          ))}
        </div>

        <nav aria-label="Related time differences" className="mt-8">
          <p className="kicker" style={{ color: "var(--accent)" }}>
            Related time differences
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/${r.slug}`}
                  className="inline-block border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    borderColor: "var(--ink)",
                    background: "var(--paper-card)",
                    boxShadow: "2px 2px 0 var(--shadow)",
                  }}
                >
                  {r.from.city.name} to {r.to.city.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <footer
          className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-3"
          style={{ borderColor: "var(--rule)" }}
        >
          <Link href="/app" className="kicker underline">
            Globe At Once, all places
          </Link>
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
        </footer>
      </div>
    </main>
  );
}
