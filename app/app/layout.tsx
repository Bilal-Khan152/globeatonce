import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/seo-pairs";

export const metadata: Metadata = {
  title: "Check a place | Globe At Once",
  description:
    "Pick a country and city. See the local time, date, holidays, working hours, best time to call and money there, in one glance.",
  alternates: { canonical: `${SITE_URL}/app` },
  openGraph: {
    title: "Check a place | Globe At Once",
    description:
      "Pick a country and city. See their time, date, holidays and money in one glance.",
    url: `${SITE_URL}/app`,
    type: "website",
    siteName: "Globe At Once",
  },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
