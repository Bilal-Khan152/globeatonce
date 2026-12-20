import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";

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
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Check a place | Globe At Once",
    description:
      "Pick a country and city. See their time, date, holidays and money in one glance.",
    images: [OG_IMAGE],
  },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
