import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "@/components/InfoShell";
import { ENTRY_PAIR_LINKS, OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";

export const metadata: Metadata = {
  title: "Globe At Once: know their time before you write",
  description:
    "Why Globe At Once exists. One page for the time, date, holidays, working hours and money of any place in the world, so you know their time before you write.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: "Globe At Once: know their time before you write",
    description:
      "One page for the time, date, holidays, working hours and money of any place in the world.",
    url: SITE_URL,
    type: "website",
    siteName: "Globe At Once",
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Globe At Once: know their time before you write",
    description:
      "One page for the time, date, holidays, working hours and money of any place in the world.",
    images: [OG_IMAGE],
  },
};

const FEATURES: { title: string; text: string }[] = [
  {
    title: "Their time, right now",
    text: "Live clock and date for 214 countries, with the gap from your place and a plain status: working, off work, weekend, or likely asleep.",
  },
  {
    title: "Best time to call",
    text: "The hours when both sides are inside working time, shown as one strip of the day. No overlap? The page says why, and who has to bend a little.",
  },
  {
    title: "Group call time",
    text: "You plus up to four places. Set real hours for each person and find the one window that works for everyone.",
  },
  {
    title: "Holidays and clock changes",
    text: "Public holidays, long weekends, and the next daylight saving change, each ready to add to your calendar.",
  },
  {
    title: "Compare places",
    text: "Up to six places side by side, or save your regular places and see them all live on one screen.",
  },
  {
    title: "Money and facts",
    text: "A live currency converter beside the capital, language, currency and calling code. Time and money, together.",
  },
];

const DIFFERENT: { title: string; text: string }[] = [
  {
    title: "Everything in one glance",
    text: "Time, status, holidays, clock changes, call windows and money live on one clean page. No hunting through six pages full of ads.",
  },
  {
    title: "Real people, real hours",
    text: "Country hours are only a starting guess. Change them per person, mark someone off today, and every answer updates around the real human.",
  },
  {
    title: "Holiday aware",
    text: "Weekends and public holidays on both sides count in every call window, so a free hour on paper is never a holiday in real life.",
  },
];

const ctaStyle = {
  borderColor: "var(--ink)",
  background: "var(--accent)",
  color: "#fff",
  boxShadow: "2px 2px 0 var(--shadow)",
} as const;

const quietStyle = {
  borderColor: "var(--ink)",
  background: "var(--paper-card)",
  boxShadow: "2px 2px 0 var(--shadow)",
} as const;

export default function HomePage() {
  return (
    <InfoShell showBack={false}>
      <p className="kicker mt-8" style={{ color: "var(--accent)" }}>
        The World Atlas
      </p>
      <h1 className="font-serif-d mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
        Before you message them, know their time.
      </h1>
      <p className="mt-4 max-w-3xl text-lg leading-8 sm:text-xl sm:leading-9">
        Globe At Once exists for one simple moment. You are about to call or
        write to someone in another country, and you stop and think: what
        time is it there? Are they working? Is it their weekend, or a public
        holiday? One page answers all of it, in one glance.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/app"
          className="border px-5 py-2.5 text-sm font-bold uppercase tracking-wider"
          style={ctaStyle}
        >
          Check a place
        </Link>
        <span className="text-sm">Free. No account. No sign-up.</span>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <section className="card p-5 sm:p-6 lg:col-span-2">
          <p className="kicker" style={{ color: "var(--accent)" }}>
            The problem
          </p>
          <h2 className="font-serif-d mt-1 text-2xl font-bold">
            The world does not share one clock
          </h2>
          <p className="mt-3 leading-7">
            Weekends fall on different days. Clocks move forward and back
            twice a year in some countries and never in others. A normal
            Tuesday for you can be a public holiday for them. The answers
            exist, but they are scattered across old pages, one fact at a
            time, and none of them ask the real question: is now a good time
            to reach this person?
          </p>
          <p className="mt-3 leading-7">
            Globe At Once puts the whole answer on one page. Pick a country
            and city, compare it with your place, and see their time, date,
            status, holidays, clock changes, best call window and money
            together.
          </p>
        </section>

        <section className="card-dashed p-5 sm:p-6">
          <p className="kicker" style={{ color: "var(--accent)" }}>
            Who it helps
          </p>
          <h2 className="font-serif-d mt-1 text-2xl font-bold">Anyone, anywhere</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
            <li>Teams spread across countries</li>
            <li>Freelancers and their clients</li>
            <li>Families and friends far from home</li>
            <li>Anyone planning a call, a trip, or a delivery date</li>
          </ul>
          <p className="mt-3 leading-7">
            It started with people who work across clocks. It is built for
            the whole world.
          </p>
        </section>
      </div>

      <h2 className="font-serif-d mt-12 text-3xl font-bold">What it does</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <section key={f.title} className="card p-5 sm:p-6">
            <h3 className="font-serif-d text-xl font-bold">{f.title}</h3>
            <p className="mt-2 text-sm leading-6">{f.text}</p>
          </section>
        ))}
      </div>

      <h2 className="font-serif-d mt-12 text-3xl font-bold">How it is different</h2>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {DIFFERENT.map((d) => (
          <section key={d.title} className="card-dashed p-5 sm:p-6">
            <h3 className="font-serif-d text-xl font-bold">{d.title}</h3>
            <p className="mt-2 text-sm leading-6">{d.text}</p>
          </section>
        ))}
      </div>

      <nav aria-label="Popular time differences" className="mt-12">
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Popular time differences
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {ENTRY_PAIR_LINKS.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/${r.slug}`}
                className="inline-block border px-3 py-1.5 text-sm font-semibold"
                style={quietStyle}
              >
                {r.from.city.name} to {r.to.city.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="card-dashed mt-12 p-5 sm:p-6">
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Open source
        </p>
        <h2 className="font-serif-d mt-1 text-2xl font-bold">
          Built in the open. Help make it better.
        </h2>
        <p className="mt-3 max-w-3xl leading-7">
          Globe At Once is open source. Anyone can contribute: fix data, add
          cities, improve the design, or report a bug. Small fixes are
          welcome, and the guide in the repo explains every step in simple
          words.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="https://github.com/Bilal-Khan152/globeatonce"
            target="_blank"
            rel="noopener noreferrer"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={quietStyle}
          >
            Contribute on GitHub
          </a>
          <Link
            href="/app"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={ctaStyle}
          >
            Check a place
          </Link>
        </div>
      </section>

      <section className="card mt-5 p-5 sm:p-6">
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Made by
        </p>
        <h2 className="font-serif-d mt-1 text-2xl font-bold">Muhammad Bilal</h2>
        <p className="mt-3 max-w-3xl leading-7">
          Globe At Once is made by Muhammad Bilal, a software engineer from
          Lahore, Pakistan. It is free to use, with no account and no
          sign-up. Your saved places stay in your own browser. Read the{" "}
          <Link href="/privacy" className="font-semibold underline">
            privacy page
          </Link>{" "}
          for the plain details.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/app"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={ctaStyle}
          >
            Check a place
          </Link>
          <a
            href="https://muhammad-bilal-engineer.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={quietStyle}
          >
            Visit his website
          </a>
        </div>
      </section>
    </InfoShell>
  );
}
