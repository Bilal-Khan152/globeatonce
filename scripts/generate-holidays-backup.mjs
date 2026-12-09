#!/usr/bin/env node
/**
 * Generates lib/holidays-backup.ts — the backup holiday dataset for the
 * countries Nager.Date returns nothing for (PK, IN, AE, SA, QA, KW, TH, MY,
 * NP, IL).
 *
 * Source: Google's public holiday calendars (free ICS feeds, no key).
 * Why embedded instead of fetched at runtime: the ICS feeds send no
 * Access-Control-Allow-Origin header, so a browser fetch is blocked by
 * CORS. This script downloads the feeds at build/refresh time instead.
 * Re-run it to refresh the data:  node scripts/generate-holidays-backup.mjs
 *
 * Filter: only entries whose DESCRIPTION starts with "Public holiday" are
 * kept. "Observance" entries (and everything else) are dropped.
 * Years kept: the current year and next year, at generation time.
 *
 * Calendar IDs below were each verified live (HTTP 200 and the feed's own
 * description naming the right country). Two traps worth knowing:
 *  - Saudi Arabia is en.saudiarabian — en.sa is South Africa.
 *  - India is en.indian and Israel is en.jewish (its feed self-describes as
 *    "Holidays in Israel"); the en.in / en.il forms do not exist.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const FEEDS = {
  PK: "en.pk#holiday@group.v.calendar.google.com",
  IN: "en.indian#holiday@group.v.calendar.google.com",
  AE: "en.ae#holiday@group.v.calendar.google.com",
  SA: "en.saudiarabian#holiday@group.v.calendar.google.com",
  QA: "en.qa#holiday@group.v.calendar.google.com",
  KW: "en.kw#holiday@group.v.calendar.google.com",
  TH: "en.th#holiday@group.v.calendar.google.com",
  MY: "en.malaysia#holiday@group.v.calendar.google.com",
  NP: "en.np#holiday@group.v.calendar.google.com",
  IL: "en.jewish#holiday@group.v.calendar.google.com",
};

const now = new Date();
const YEARS = [now.getFullYear(), now.getFullYear() + 1];

function unfold(text) {
  const lines = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    if ((raw.startsWith(" ") || raw.startsWith("\t")) && lines.length) {
      lines[lines.length - 1] += raw.slice(1);
    } else if (raw.trim()) {
      lines.push(raw);
    }
  }
  return lines;
}

function unescapeText(v) {
  return v
    .replace(/\\n/g, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function parseEvents(text) {
  const events = [];
  let cur = null;
  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      cur = {};
    } else if (line === "END:VEVENT") {
      if (cur) events.push(cur);
      cur = null;
    } else if (cur && line.includes(":")) {
      const idx = line.indexOf(":");
      const key = line.slice(0, idx).split(";")[0];
      const value = line.slice(idx + 1);
      if (!(key in cur)) cur[key] = value;
    }
  }
  return events;
}

/** "20260320" or "20260320T000000Z" -> {y, m, d} or null. */
function parseDate(v) {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(v || "");
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function toStr({ y, m, d }) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function addDays(date, n) {
  const t = new Date(Date.UTC(date.y, date.m - 1, date.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function daysBetween(a, b) {
  return Math.round(
    (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000,
  );
}

async function main() {
  const out = {};
  const report = [];
  for (const [code, calId] of Object.entries(FEEDS)) {
    const url = `https://calendar.google.com/calendar/ical/${encodeURIComponent(calId)}/public/basic.ics`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${code}: feed returned HTTP ${res.status}`);
    const text = await res.text();
    const events = parseEvents(text);
    const publicEvents = events.filter((e) =>
      (e.DESCRIPTION || "").startsWith("Public holiday"),
    );
    const byKey = new Map();
    for (const e of publicEvents) {
      const start = parseDate(e.DTSTART);
      if (!start) continue;
      const end = parseDate(e.DTEND);
      const span = end ? Math.max(1, daysBetween(start, end)) : 1;
      const name = unescapeText(e.SUMMARY || "");
      if (!name) continue;
      // Expand multi-day events into one entry per day so
      // "today is a holiday" works on every day of the holiday.
      for (let i = 0; i < span; i++) {
        const date = toStr(addDays(start, i));
        const year = Number(date.slice(0, 4));
        if (!YEARS.includes(year)) continue;
        byKey.set(`${date}|${name}`, { date, name });
      }
    }
    const list = [...byKey.values()].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    out[code] = list;
    report.push({
      code,
      calId,
      totalEvents: events.length,
      publicEvents: publicEvents.length,
      keptEntries: list.length,
      kept2026: list.filter((h) => h.date.startsWith(String(YEARS[0]))).length,
      keptNext: list.filter((h) => h.date.startsWith(String(YEARS[1]))).length,
    });
    console.log(
      `${code} (${calId}): ${events.length} events, ${publicEvents.length} public-holiday, ${list.length} entries kept for ${YEARS.join("+")}`,
    );
  }

  const generated = now.toISOString().slice(0, 10);
  const body = `// GENERATED FILE — do not edit by hand.
// Generated ${generated} by scripts/generate-holidays-backup.mjs — re-run that
// script to refresh. Source: Google public holiday calendar ICS feeds
// (free, no key). Only entries marked "Public holiday" are included;
// observances are excluded. Keeps ${YEARS.join(" and ")} where the feed
// publishes them (the PK and NP feeds currently publish no ${YEARS[1]}
// entries, so those two countries cover ${YEARS[0]} only for now).
// This is the BACKUP holiday source for the countries Nager.Date returns
// nothing for. Nager.Date stays the primary source for all other countries.

export interface BackupHoliday {
  date: string; // YYYY-MM-DD
  name: string;
}

export const HOLIDAYS_BACKUP: Record<string, BackupHoliday[]> = ${JSON.stringify(out, null, 2)};
`;
  const target = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "lib",
    "holidays-backup.ts",
  );
  writeFileSync(target, body);
  console.log(`Wrote ${target}`);
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
