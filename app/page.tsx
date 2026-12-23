import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "@/components/InfoShell";
import WorldMap from "@/components/WorldMap";
import { HOME_PAIR_LINKS, OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";

export const metadata: Metadata = {
  title: "Globe At Once | Time Difference Calculator and World Clock",
  description:
    "Globe At Once is a free time difference calculator and world clock. What time is it there? See working hours, public holidays, clock changes and the best time to call, in one glance.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: "Globe At Once | Time Difference Calculator and World Clock",
    description:
      "Globe At Once answers one question: what time is it there? Working hours, public holidays and the best time to call, in one glance.",
    url: SITE_URL,
    type: "website",
    siteName: "Globe At Once",
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Globe At Once | Time Difference Calculator and World Clock",
    description:
      "Globe At Once answers one question: what time is it there? Working hours, public holidays and the best time to call, in one glance.",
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

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I find the time difference between two cities?",
    a: "Search a city and Globe At Once compares it with your place. You see the exact gap in hours and minutes, both live clocks, and whether the other city is ahead or behind you.",
  },
  {
    q: "What is the best time to call someone in another country?",
    a: "The best time to call is when both sides are inside working hours and neither side has a weekend or public holiday. Globe At Once works this out for you and shows the next open window with both local times.",
  },
  {
    q: "Does it show public holidays and working hours?",
    a: "Yes. Each place shows its typical working hours, weekend days, next public holidays and the next clock change, so a free hour on paper is never a holiday in real life.",
  },
  {
    q: "Can I convert a meeting time between time zones?",
    a: "Yes. City pages convert common hours both ways, and the full page checks any place against yours. Share links carry the same answer, so the other person sees it in their own time.",
  },
  {
    q: "Is Globe At Once free?",
    a: "Yes. It is free, open source, and needs no account or sign-up. Saved places stay in your own browser.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Globe At Once",
      alternateName: ["globeatonce", "GlobeAtOnce"],
      url: SITE_URL,
      inLanguage: "en",
      sameAs: ["https://github.com/Bilal-Khan152/globeatonce"],
      description:
        "Globe At Once is a time difference calculator and world clock with working hours, public holidays and best time to call.",
    },
    {
      "@type": "WebApplication",
      name: "Globe At Once",
      alternateName: ["globeatonce", "GlobeAtOnce"],
      url: `${SITE_URL}/app`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      creator: {
        "@type": "Person",
        name: "Muhammad Bilal",
        url: "https://muhammad-bilal-engineer.vercel.app/",
        sameAs: [
          "https://github.com/Bilal-Khan152",
          "https://www.linkedin.com/in/muhammad-bilal-engineer/",
        ],
      },
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="grid items-center gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
        <div>
      <p className="kicker mt-8" style={{ color: "var(--accent)" }}>
        Globe At Once · The World Atlas
      </p>
      <h1 className="font-serif-d mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
        Before you message them, know their time.
      </h1>
      <p className="mt-4 max-w-3xl text-lg leading-8 sm:text-xl sm:leading-9">
        Globe At Once exists for one simple moment. You are about to call or
        write to someone in another country, and you stop and think: what
        time is it there? Are they working? Is it their weekend, or a public
        holiday? One page answers all of it, in one glance. A free time
        difference calculator, world clock and time zone converter, built
        around one question: is now a good time to reach them?
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/app"
          className="border px-5 py-2.5 text-sm font-bold uppercase tracking-wider"
          style={ctaStyle}
        >
          Get started
        </Link>
        <span className="text-sm">Free. No account. No sign-up.</span>
      </div>
        </div>
        <div className="mx-auto w-full max-w-xl lg:max-w-none">
          <WorldMap />
        </div>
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
          {HOME_PAIR_LINKS.map((r) => (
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

      <h2 className="font-serif-d mt-12 text-3xl font-bold">
        Time difference questions, answered
      </h2>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {FAQS.map((f) => (
          <section key={f.q} className="card p-5 sm:p-6">
            <h3 className="font-serif-d text-xl font-bold">{f.q}</h3>
            <p className="mt-2 text-sm leading-6">{f.a}</p>
          </section>
        ))}
      </div>

      <section className="card-dashed mt-12 p-5 sm:p-6">
        <p className="kicker" style={{ color: "var(--accent)" }}>
          Open source
        </p>
        <h2 className="font-serif-d mt-1 text-2xl font-bold">
          Built in the open. Help make it better.
        </h2>
        <p className="mt-3 max-w-3xl leading-7">
          Globe At Once is open source. Anyone can contribute: fix data, add
          cities, improve the design, or report a bug. Feature suggestions
          are welcome too. Small fixes are welcome, and the guide in the repo
          explains every step in simple words.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="https://github.com/Bilal-Khan152/globeatonce"
            target="_blank"
            rel="noopener noreferrer"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={quietStyle}
          >
            <span className="inline-flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
              Contribute on GitHub
            </span>
          </a>
          <Link
            href="/app"
            className="border px-4 py-2 text-sm font-bold uppercase tracking-wider"
            style={ctaStyle}
          >
            Get started
          </Link>
        </div>
      </section>

    </InfoShell>
  );
}
