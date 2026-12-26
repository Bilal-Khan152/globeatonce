// City-pair SEO pages: /lahore-to-new-york
//
// One readable URL per directed city pair, server-rendered so Google can
// read the answer in the HTML. The ?c=&city= share links stay as they are;
// these pages are the public, indexable door into the same app.
//
// SITE_URL is the single place the public origin lives. The domain is not
// bought yet — set NEXT_PUBLIC_SITE_URL at deploy time if it changes.

import { COUNTRIES, type City, type Country } from "./data";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://globeatonce.com"
).replace(/\/$/, "");

// Share picture shown when a link is sent on WhatsApp, LinkedIn and similar.
export const OG_IMAGE = `${SITE_URL}/og-v2.png`;
export const OG_IMAGE_META = {
  url: OG_IMAGE,
  width: 1200,
  height: 630,
  alt: "Globe At Once: know their time before you write",
};

export interface PairCity {
  city: City;
  country: Country;
  /** Canonical URL slug for this city, e.g. "new-york". */
  slug: string;
}

/** "Ho Chi Minh City" -> "ho-chi-minh-city", "São Paulo" -> "sao-paulo". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Slug index over every city in the data.
//
// Disambiguation rule (deterministic): a city's canonical slug is its plain
// name slug while that is unique across all 305 cities. If two cities ever
// share a name slug, the first in COUNTRIES order keeps the plain slug and
// each later one gets "-{country-code}" appended (e.g. "cambridge-gb").
// The resolver accepts canonical slugs only, so every pair URL maps to
// exactly one pair of cities. Today no name slug collides, so every slug
// is the plain city name.
const BY_SLUG = new Map<string, PairCity>();
const ALL: PairCity[] = [];

for (const country of COUNTRIES) {
  for (const city of country.cities) {
    const plain = slugify(city.name);
    const slug = BY_SLUG.has(plain)
      ? `${plain}-${country.code.toLowerCase()}`
      : plain;
    const entry: PairCity = { city, country, slug };
    BY_SLUG.set(slug, entry);
    ALL.push(entry);
  }
}

export function cityBySlug(slug: string): PairCity | null {
  return BY_SLUG.get(slug) ?? null;
}

export function pairSlug(from: PairCity, to: PairCity): string {
  return `${from.slug}-to-${to.slug}`;
}

export interface CityPair {
  from: PairCity;
  to: PairCity;
  slug: string;
}

/**
 * Parse "{from}-to-{to}". A city slug may itself contain "-to-" in theory,
 * so every split point is tried left to right and the first split where
 * both sides resolve to real (different) cities wins. No split resolving
 * means the URL is not a pair page: the route returns a proper 404.
 */
export function resolvePairSlug(raw: string): CityPair | null {
  const slug = raw.toLowerCase();
  let idx = slug.indexOf("-to-");
  while (idx > 0) {
    const from = cityBySlug(slug.slice(0, idx));
    const to = cityBySlug(slug.slice(idx + 4));
    if (from && to && from.slug !== to.slug) {
      return { from, to, slug: pairSlug(from, to) };
    }
    idx = slug.indexOf("-to-", idx + 1);
  }
  return null;
}

// Curated popular pairs, pre-rendered at build time and listed in the
// sitemap. Every other valid pair still works: the route renders it on
// first request and caches it (ISR), it just is not in the sitemap.
// Pairs are listed once and generated in both directions.
const POPULAR_COMBOS: [string, string][] = [
  ["lahore", "new-york"], ["lahore", "london"], ["lahore", "toronto"],
  ["lahore", "dubai"], ["karachi", "london"], ["karachi", "dubai"],
  ["karachi", "new-york"], ["islamabad", "london"], ["delhi", "new-york"],
  ["delhi", "london"], ["delhi", "dubai"], ["delhi", "singapore"],
  ["mumbai", "london"], ["mumbai", "new-york"], ["mumbai", "dubai"],
  ["bangalore", "san-francisco"], ["bangalore", "london"],
  ["dhaka", "london"], ["dhaka", "new-york"], ["dhaka", "dubai"],
  ["kathmandu", "london"], ["manila", "new-york"], ["manila", "dubai"],
  ["manila", "singapore"], ["bangkok", "london"], ["bangkok", "tokyo"],
  ["kuala-lumpur", "london"], ["kuala-lumpur", "sydney"],
  ["singapore", "london"], ["singapore", "new-york"],
  ["singapore", "sydney"], ["hong-kong", "london"],
  ["hong-kong", "new-york"], ["shanghai", "new-york"],
  ["beijing", "london"], ["tokyo", "new-york"], ["tokyo", "london"],
  ["tokyo", "sydney"], ["seoul", "new-york"], ["sydney", "london"],
  ["sydney", "new-york"], ["sydney", "los-angeles"],
  ["auckland", "london"], ["auckland", "sydney"],
  ["dubai", "london"], ["dubai", "new-york"], ["dubai", "singapore"],
  ["riyadh", "london"], ["doha", "london"], ["istanbul", "london"],
  ["istanbul", "new-york"], ["cairo", "london"], ["lagos", "london"],
  ["lagos", "new-york"], ["nairobi", "london"],
  ["johannesburg", "london"], ["cape-town", "london"],
  ["london", "new-york"], ["london", "toronto"],
  ["london", "los-angeles"], ["london", "chicago"],
  ["london", "san-francisco"], ["london", "berlin"],
  ["london", "paris"], ["london", "amsterdam"], ["london", "dublin"],
  ["berlin", "new-york"], ["paris", "new-york"], ["amsterdam", "new-york"],
  ["madrid", "new-york"], ["rome", "new-york"], ["zurich", "new-york"],
  ["toronto", "new-york"], ["toronto", "london"],
  ["vancouver", "london"], ["new-york", "los-angeles"],
  ["new-york", "chicago"], ["new-york", "san-francisco"],
  ["new-york", "sao-paulo"], ["new-york", "mexico-city"],
  ["los-angeles", "tokyo"], ["los-angeles", "sydney"],
  ["san-francisco", "tokyo"], ["chicago", "london"],
  ["sao-paulo", "london"], ["mexico-city", "london"],
  ["buenos-aires", "london"], ["jakarta", "singapore"],
  ["jakarta", "london"], ["osaka", "new-york"],
];

export const POPULAR_PAIR_SLUGS: string[] = (() => {
  const slugs = new Set<string>();
  for (const [a, b] of POPULAR_COMBOS) {
    const from = cityBySlug(a);
    const to = cityBySlug(b);
    if (!from || !to) continue; // a renamed city must not break the build
    slugs.add(pairSlug(from, to));
    slugs.add(pairSlug(to, from));
  }
  return [...slugs].sort();
})();

/** Related links for a pair page: reverse pair + same from-city to other
 *  popular destinations, so crawlers and readers can walk the graph. */
export function relatedPairs(pair: CityPair, limit = 8): CityPair[] {
  const out: CityPair[] = [];
  const seen = new Set<string>([pair.slug]);
  const push = (p: CityPair | null) => {
    if (p && !seen.has(p.slug) && out.length < limit) {
      seen.add(p.slug);
      out.push(p);
    }
  };
  push(resolvePairSlug(pairSlug(pair.to, pair.from)));
  for (const slug of POPULAR_PAIR_SLUGS) {
    if (slug.startsWith(`${pair.from.slug}-to-`)) push(resolvePairSlug(slug));
  }
  for (const slug of POPULAR_PAIR_SLUGS) {
    if (slug.endsWith(`-to-${pair.to.slug}`)) push(resolvePairSlug(slug));
  }
  return out;
}

export { ALL as ALL_PAIR_CITIES };

/** Find the PairCity for an app place (country code + city name). */
export function pairCityFor(countryCode: string, cityName: string): PairCity | null {
  return ALL.find((e) => e.country.code === countryCode && e.city.name === cityName) ?? null;
}

const HUB_SLUGS = ["london", "new-york", "dubai", "singapore", "toronto", "sydney", "berlin", "tokyo"];

/** Related pair links to show inside the app for a checked place:
 *  popular pairs from that city first, topped up with hub cities so
 *  every place gets suggestions. */
export function relatedPairLinksFor(countryCode: string, cityName: string, limit = 8): CityPair[] {
  const me = pairCityFor(countryCode, cityName);
  if (!me) return [];
  const out: CityPair[] = [];
  const seen = new Set<string>();
  const push = (pair: CityPair | null) => {
    if (pair && !seen.has(pair.slug) && out.length < limit) { seen.add(pair.slug); out.push(pair); }
  };
  for (const slug of POPULAR_PAIR_SLUGS) {
    if (slug.startsWith(`${me.slug}-to-`)) push(resolvePairSlug(slug));
  }
  for (const hub of HUB_SLUGS) {
    if (hub !== me.slug) push(resolvePairSlug(`${me.slug}-to-${hub}`));
  }
  return out;
}

/** Popular pair links for the homepage: more internal doors for search. */
export const HOME_PAIR_LINKS: CityPair[] = [
  "lahore-to-london", "lahore-to-new-york", "karachi-to-dubai", "delhi-to-london",
  "london-to-new-york", "dubai-to-london", "singapore-to-london", "sydney-to-london",
  "new-york-to-london", "london-to-dubai", "toronto-to-london", "delhi-to-dubai",
  "mumbai-to-london", "tokyo-to-new-york", "sydney-to-new-york", "karachi-to-london",
].map((slug) => resolvePairSlug(slug)).filter((p): p is CityPair => p !== null);

/** Popular pair links for the entry screen. */
export const ENTRY_PAIR_LINKS: CityPair[] = [
  "lahore-to-london", "lahore-to-new-york", "karachi-to-dubai", "delhi-to-london",
  "london-to-new-york", "dubai-to-london", "singapore-to-london", "sydney-to-london",
].map((slug) => resolvePairSlug(slug)).filter((p): p is CityPair => p !== null);
