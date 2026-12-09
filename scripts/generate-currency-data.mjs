#!/usr/bin/env node
/**
 * Generates the currency-code and time-zone-to-country data the currency
 * converter in the almanac box needs.
 *
 * Two outputs:
 *  1. lib/data.ts — adds a `currencyCode` (ISO 4217) field to every
 *     CountryExtras entry, inserted right after the existing `currency`
 *     text. Every other field is preserved verbatim; only the code is
 *     added. Countries whose source entry has no currency keep an empty
 *     code, and the converter honestly hides for them.
 *  2. lib/tz-country.ts — a generated TZ_TO_COUNTRY map (IANA zone name ->
 *     ISO country code) built from the system tz database files
 *     /usr/share/zoneinfo/zone.tab and zone1979.tab. The app knows only
 *     the visitor's time zone; this map turns that zone into the visitor's
 *     country, and from there into their currency. Zones not in the map
 *     (e.g. Etc/UTC) simply mean the converter does not render.
 *
 * Currency source: the mledoze/countries open dataset (the same dataset
 * the almanac extras were generated from). A country's code is the first
 * currency listed for it in that dataset.
 *
 * Re-run to refresh:  node scripts/generate-currency-data.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATASET_URL =
  "https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json";
const ZONE_FILES = [
  "/usr/share/zoneinfo/zone.tab",
  "/usr/share/zoneinfo/zone1979.tab",
];

async function main() {
  // --- currency codes -------------------------------------------------
  const res = await fetch(DATASET_URL);
  if (!res.ok) throw new Error(`dataset returned HTTP ${res.status}`);
  const dataset = await res.json();
  const codeByCountry = new Map();
  for (const entry of dataset) {
    const currencies = entry.currencies ? Object.keys(entry.currencies) : [];
    codeByCountry.set(entry.cca2, currencies[0] ?? "");
  }

  const dataPath = join(ROOT, "lib", "data.ts");
  let data = readFileSync(dataPath, "utf8");

  if (!data.includes("currencyCode: string;")) {
    data = data.replace(
      "  currency: string;\n",
      "  currency: string;\n  currencyCode: string; // ISO 4217 code, added by scripts/generate-currency-data.mjs\n",
    );
  }

  let withCode = 0;
  let emptyCode = 0;
  const missing = [];
  const entryRe =
    /^(\s*)([A-Z]{2}): \{ capital: "(?:[^"\\]|\\.)*", currency: "(?:[^"\\]|\\.)*", /gm;
  data = data.replace(entryRe, (match, indent, code) => {
    if (match.includes("currencyCode:")) return match; // idempotent
    const cur = codeByCountry.get(code);
    if (cur === undefined) {
      missing.push(code);
      emptyCode++;
      return `${match}currencyCode: "", `;
    }
    if (cur) withCode++;
    else emptyCode++;
    return `${match}currencyCode: "${cur}", `;
  });
  writeFileSync(dataPath, data);
  console.log(
    `lib/data.ts: ${withCode} extras entries got a currency code, ${emptyCode} honestly empty` +
      (missing.length ? ` (not in dataset: ${missing.join(", ")})` : ""),
  );

  // --- time zone -> country map ---------------------------------------
  const tzToCountry = {};
  for (const file of ZONE_FILES) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!line || line.startsWith("#")) continue;
      const [codes, , tz] = line.split("\t");
      if (!codes || !tz) continue;
      if (!(tz in tzToCountry)) tzToCountry[tz] = codes.split(",")[0];
    }
  }
  const sorted = Object.fromEntries(
    Object.entries(tzToCountry).sort(([a], [b]) => a.localeCompare(b)),
  );
  const generated = new Date().toISOString().slice(0, 10);
  const body = `// GENERATED FILE — do not edit by hand.
// Generated ${generated} by scripts/generate-currency-data.mjs — re-run that
// script to refresh. Source: the IANA time zone database files zone.tab and
// zone1979.tab (country code listed for each zone; first listing wins).
// Used to derive the visitor's country (and so their currency) from the
// only thing the browser tells us: their time zone. Zones absent here
// (e.g. Etc/UTC) mean no country can be derived and the currency
// converter in the almanac box does not render.

export const TZ_TO_COUNTRY: Record<string, string> = ${JSON.stringify(sorted, null, 2)};
`;
  const tzPath = join(ROOT, "lib", "tz-country.ts");
  writeFileSync(tzPath, body);
  console.log(
    `lib/tz-country.ts: ${Object.keys(sorted).length} zones mapped to countries`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
