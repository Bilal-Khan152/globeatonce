import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SITE_URL } from "@/lib/seo-pairs";

// The awareness page is the homepage now. Old /about links land there.
export const metadata: Metadata = {
  title: "Globe At Once: know their time before you write",
  alternates: { canonical: SITE_URL },
};

export default function AboutPage() {
  redirect("/");
}
