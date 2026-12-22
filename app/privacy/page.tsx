import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "@/components/InfoShell";
import { OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";

export const metadata: Metadata = {
  title: "Privacy | Globe At Once",
  description:
    "The Globe At Once privacy policy in plain words. No account, no sign-up, no ads. Simple visitor counting with Google Analytics. Your saved places stay in your own browser.",
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    title: "Privacy | Globe At Once",
    description:
      "No account, no sign-up, no ads. Simple visitor counting with Google Analytics. Your saved places stay in your own browser.",
    url: `${SITE_URL}/privacy`,
    type: "website",
    siteName: "Globe At Once",
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy | Globe At Once",
    description:
      "No account, no sign-up, no ads. Simple visitor counting with Google Analytics. Your saved places stay in your own browser.",
    images: [OG_IMAGE],
  },
};

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "No account, no sign-up",
    body: (
      <p>
        Globe At Once has no accounts. You never give a name, email, or
        password, and there is no user database. Everything works the moment
        the page opens.
      </p>
    ),
  },
  {
    title: "What stays in your browser",
    body: (
      <>
        <p>
          A few choices are saved in your browser&apos;s local storage, on
          your own device only: your saved places and their names, places you checked lately, your
          chosen place, edited working hours, dark or light mode, and the
          12h or 24h clock choice.
        </p>
        <p className="mt-3">
          This information is never sent to us. There is no server account
          behind it. Clearing your browser site data removes it completely.
        </p>
      </>
    ),
  },
  {
    title: "Your place, no location permission",
    body: (
      <p>
        Your place is guessed from your browser&apos;s time zone setting
        only. Globe At Once does not ask for GPS, does not ask for location
        permission to set your place. Visitor counting below sees only an
        approximate country and city, never an exact location. You
        can change the place by hand at any time.
      </p>
    ),
  },
  {
    title: "Share links",
    body: (
      <p>
        A share link carries place names in the link itself, for example a
        country and city, so the person who opens it sees the same page.
        Nothing else travels in the link. Anyone with the link can see those
        place names, so share it the way you would share any link.
      </p>
    ),
  },
  {
    title: "Public data from other services",
    body: (
      <>
        <p>
          To show fresh facts, the page loads public holiday data, currency
          exchange rates, and flag images from third-party services. Like
          any web request, those services can see a normal request from your
          browser, including your IP address, the same as opening any
          website.
        </p>
        <p className="mt-3">
          No personal information is sent with those requests. A holiday
          request asks about a country, a rate request asks about
          currencies. Nothing about you is attached.
        </p>
      </>
    ),
  },
  {
    title: "Calendar buttons",
    body: (
      <p>
        Add to calendar buttons open Google Calendar or Outlook with the
        event already filled in, or download a calendar file. Nothing is
        added to your calendar until you press save there yourself.
      </p>
    ),
  },
  {
    title: "Visitor counting with Google Analytics",
    body: (
      <>
        <p>
          Globe At Once uses Google Analytics to count visitors. It shows
          which pages are opened, the approximate country and city visitors
          come from, the device and browser type, and which site or search
          sent them here. A few plain actions are counted too, like checking
          a place, saving a place, copying a share link, and opening group
          call time. Only the action name and a count of places are sent,
          never a saved place name.
        </p>
        <p className="mt-3">
          Google Analytics sets cookies in your browser to tell visits
          apart. There are no ads, and this counting is not used to sell
          anything or build a profile of you. It answers one question: are
          people finding Globe At Once, and from which countries?
        </p>
        <p className="mt-3">
          Your saved places, their names, and your other choices still stay
          in your own browser only, as said above. Analytics never receives
          them. There is still no account and no sign-up.
        </p>
        <p className="mt-3">
          If you do not want to be counted, block cookies for this site in
          your browser settings, use a tracker blocker, or install
          Google&apos;s Analytics opt-out browser add-on. Globe At Once
          works the same either way.
        </p>
      </>
    ),
  },
  {
    title: "Questions",
    body: (
      <p>
        Globe At Once is made by Muhammad Bilal. Questions about this page
        can reach him through his{" "}
        <a
          href="https://muhammad-bilal-engineer.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline"
        >
          website
        </a>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <InfoShell>
      <p className="kicker mt-8" style={{ color: "var(--accent)" }}>
        Privacy
      </p>
      <h1 className="font-serif-d mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
        Your data stays with you.
      </h1>
      <p className="mt-4 max-w-3xl text-lg leading-8">
        The short version: no account, no sign-up, no ads. Visitors are
        counted with Google Analytics, in the open. Your saved places live
        in your own browser and are never sent to us. The
        rest of this page says the same thing slowly, so nothing is hidden.
      </p>
      <p className="kicker mt-4">Last updated: 23 December 2026</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {SECTIONS.map((s) => (
          <section key={s.title} className="card p-5 sm:p-6">
            <h2 className="font-serif-d text-2xl font-bold">{s.title}</h2>
            <div className="mt-3 leading-7">{s.body}</div>
          </section>
        ))}
      </div>

      <p className="mt-8 max-w-3xl leading-7">
        Back to the{" "}
        <Link href="/app" className="font-semibold underline">
          atlas
        </Link>
        , or read{" "}
        <Link href="/" className="font-semibold underline">
          why Globe At Once exists
        </Link>
        .
      </p>
    </InfoShell>
  );
}
