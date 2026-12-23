import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Archivo } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import Script from "next/script";
import Providers from "./providers";
import { OG_IMAGE, OG_IMAGE_META, SITE_URL } from "@/lib/seo-pairs";
import "./globals.css";

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "600", "900"],
  style: ["normal", "italic"],
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "700"],
});
const sans = Archivo({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Globe At Once",
  authors: [{ name: "Muhammad Bilal", url: "https://muhammad-bilal-engineer.vercel.app/" }],
  creator: "Muhammad Bilal",
  publisher: "Muhammad Bilal",
  title: "Globe At Once | Time Difference Calculator and World Clock",
  description:
    "Globe At Once is a free time difference calculator and world clock. See the current time, working hours, public holidays and best time to call any place in the world.",
  alternates: { canonical: "/" },
  verification: {
    google: "dYaOy3ftRjrMG9gBnPEAy3kH2nQpb4gjiGNVVCLR6tI",
  },
  openGraph: {
    title: "Globe At Once | Time Difference Calculator and World Clock",
    description:
      "Globe At Once is a free time difference calculator and world clock. See the current time, working hours, public holidays and best time to call any place in the world.",
    url: SITE_URL,
    type: "website",
    siteName: "Globe At Once",
    images: [OG_IMAGE_META],
  },
  twitter: {
    card: "summary_large_image",
    title: "Globe At Once | Time Difference Calculator and World Clock",
    description:
      "Globe At Once is a free time difference calculator and world clock. See the current time, working hours, public holidays and best time to call any place in the world.",
    images: [OG_IMAGE],
  },
};

// Runs before first paint: saved theme choice wins, else the visitor's
// system preference — so there is no flash of the wrong theme.
const themeInit = `(function(){try{var t=localStorage.getItem("globeatonce:theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${mono.variable} ${sans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        {/* AntD styles extracted into the server HTML: without this the
            fields render destroyed (collapsed bars, hanging chevron)
            until client JS injects the CSS-in-JS styles after reload */}
        <AntdRegistry>
          <Providers>{children}</Providers>
        </AntdRegistry>
        {/* Google Analytics: visitor counts and countries only.
            The measurement ID is public by design. See /privacy. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-2EVFRX3N8D"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-2EVFRX3N8D');`}
        </Script>
      </body>
    </html>
  );
}
