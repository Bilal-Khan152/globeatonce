import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";

export const metadata: Metadata = {
  applicationName: "Globe At Once",
  title: "Globe At Once App | World Clock and Time Zone Converter",
  description:
    "Globe At Once app: what time is it there? Search a city to see the current time, date, working hours, public holidays, best time to call and money, in one glance.",
  alternates: { canonical: `${SITE_URL}/app` },
  openGraph: {
    title: "Globe At Once App | World Clock and Time Zone Converter",
    description:
      "Globe At Once app. Search a city. See the current time, working hours, public holidays and best time to call, in one glance.",
    url: `${SITE_URL}/app`,
    type: "website",
    siteName: "Globe At Once",
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Globe At Once App | World Clock and Time Zone Converter",
    description:
      "Globe At Once app. Search a city. See the current time, working hours, public holidays and best time to call, in one glance.",
    images: [OG_IMAGE],
  },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
