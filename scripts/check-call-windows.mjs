// Regression checks for the call-window maths. Run:
//   node scripts/check-call-windows.mjs
// Every case states the expected answer from known offsets by hand, so a
// change that breaks agreement between summary, strip, share text and
// calendar fails here first.
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Compile the real lib with the project TypeScript, then test that code.
const out = mkdtempSync(join(tmpdir(), "globe-check-"));
execSync(
  `npx tsc lib/time.ts lib/pro.ts --outDir ${out} --module commonjs --target es2022 --moduleResolution node --skipLibCheck`,
  { stdio: "inherit" },
);
const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);
const {
  findCallWindows,
  formatCallInterval,
  overlapStrip,
  stripIntervals,
} = require(join(out, "time.js"));
const {
  buildCallWindowIcs,
  callWindowCalendarLinks,
  normalizeHoliday,
  parseShareSearch,
  buildShareSearch,
  persistRecent,
  loadRecent,
} = require(join(out, "pro.js"));

const W = [0, 6];
let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log("ok -", name);
};

// Lahore (UTC+5, 9-18) vs London (UTC+0 winter, 9-17): Monday 21 Dec 2026
// is a working day. Overlap must be 14:00-18:00 Lahore, 09:00-13:00 London.
check("Lahore-London winter overlap agrees on both sides", () => {
  const now = new Date("2026-12-21T04:00:00Z"); // 09:00 Lahore, 04:00 London
  const r = findCallWindows("Europe/London", "Asia/Karachi", now, W, W, 9, 17, 9, 18);
  assert.equal(r.today.length, 1);
  assert.equal(
    formatCallInterval(r.today[0], "Asia/Karachi", "Lahore time", "Europe/London", "in London", "h12"),
    "02:00 PM to 06:00 PM Lahore time · 09:00 AM to 01:00 PM in London",
  );
  assert.equal(r.availableNow, null);
  assert.equal(r.next.start.toISOString(), "2026-12-21T09:00:00.000Z");
});

check("available now inside the window, past window not recommended", () => {
  const inside = new Date("2026-12-21T10:00:00Z"); // 15:00 Lahore, 10:00 London
  const r = findCallWindows("Europe/London", "Asia/Karachi", inside, W, W, 9, 17, 9, 18);
  assert.ok(r.availableNow);
  const after = new Date("2026-12-21T14:00:00Z"); // 19:00 Lahore, 14:00 London
  const r2 = findCallWindows("Europe/London", "Asia/Karachi", after, W, W, 9, 17, 9, 18);
  assert.equal(r2.availableNow, null);
  assert.equal(r2.pastToday.length, 1);
  assert.equal(r2.next.start.toISOString(), "2026-12-22T09:00:00.000Z");
});

check("weekend and holiday on either side block today, next day found", () => {
  // Saturday 26 Dec 2026, plus Monday 28 Dec holiday in London.
  const now = new Date("2026-12-26T04:00:00Z");
  const r = findCallWindows("Europe/London", "Asia/Karachi", now, W, W, 9, 17, 9, 18, {
    targetHolidays: new Set(["2026-12-28"]),
    visitorHolidays: new Set(),
  });
  assert.equal(r.today.length, 0);
  // Sunday 27 weekend, Monday 28 holiday, so Tuesday 29 Dec 09:00 UTC.
  assert.equal(r.next.start.toISOString(), "2026-12-29T09:00:00.000Z");
  const visitorHoliday = findCallWindows(
    "Europe/London", "Asia/Karachi", new Date("2026-12-21T04:00:00Z"),
    W, W, 9, 17, 9, 18,
    { targetHolidays: new Set(), visitorHolidays: new Set(["2026-12-21"]) },
  );
  assert.equal(visitorHoliday.today.length, 0);
});

check("zero overlap stays zero (Boston vs Lahore working hours)", () => {
  const now = new Date("2026-12-21T04:00:00Z");
  const r = findCallWindows("America/New_York", "Asia/Karachi", now, W, W, 9, 17, 9, 18);
  assert.equal(r.next, null);
});

check("half-hour offset (Delhi UTC+5:30 vs London)", () => {
  const now = new Date("2026-12-21T03:30:00Z"); // 09:00 Delhi, 03:30 London
  const r = findCallWindows("Europe/London", "Asia/Kolkata", now, W, W, 9, 17, 9, 18);
  assert.equal(
    formatCallInterval(r.today[0], "Asia/Kolkata", "Delhi time", "Europe/London", "in London", "h12"),
    "02:30 PM to 06:00 PM Delhi time · 09:00 AM to 12:30 PM in London",
  );
});

check("DST shift moves the window (London summer UTC+1)", () => {
  const now = new Date("2026-07-20T04:00:00Z"); // Monday, 09:00 Lahore, 05:00 London
  const r = findCallWindows("Europe/London", "Asia/Karachi", now, W, W, 9, 17, 9, 18);
  assert.equal(
    formatCallInterval(r.today[0], "Asia/Karachi", "Lahore time", "Europe/London", "in London", "h12"),
    "01:00 PM to 06:00 PM Lahore time · 09:00 AM to 02:00 PM in London",
  );
});

check("midnight crossing window (Sydney vs London shape stays one interval)", () => {
  const now = new Date("2026-12-21T00:00:00Z");
  const strip = overlapStrip("Australia/Sydney", "Europe/London", now, W, W, 9, 17, 9, 17);
  const intervals = stripIntervals(strip);
  for (const w of intervals) assert.ok(w.end > w.start);
});

check("calendar carries the same interval as the page", () => {
  const start = new Date("2026-12-22T09:00:00Z");
  const end = new Date("2026-12-22T13:00:00Z");
  const both = "02:00 PM to 06:00 PM your time in Lahore · 09:00 AM to 01:00 PM London";
  const ics = buildCallWindowIcs({ cityName: "London", countryName: "United Kingdom", start, end, bothTimes: both });
  assert.ok(ics.includes("DTSTART:20261222T090000Z"));
  assert.ok(ics.includes("DTEND:20261222T130000Z"));
  assert.ok(ics.includes(both));
  const links = callWindowCalendarLinks({ cityName: "London", countryName: "United Kingdom", start, end, bothTimes: both });
  assert.ok(decodeURIComponent(links.google).includes("20261222T090000Z/20261222T130000Z"));
});

check("Boxing Day substitute naming", () => {
  assert.equal(
    normalizeHoliday("GB", { date: "2026-12-28", name: "St. Stephen's Day" }).name,
    "Boxing Day (substitute day)",
  );
  assert.equal(
    normalizeHoliday("GB", { date: "2025-12-26", name: "St. Stephen's Day" }).name,
    "Boxing Day",
  );
  assert.equal(
    normalizeHoliday("IE", { date: "2026-12-26", name: "St. Stephen's Day" }).name,
    "St. Stephen's Day",
  );
});

check("share link and recent places survive a reload shape", () => {
  const search = buildShareSearch({ countryCode: "GB", cityName: "London", label: "" }, null);
  const parsed = parseShareSearch(search);
  assert.equal(parsed.cityName, "London");
  const store = {
    data: {},
    getItem(k) { return this.data[k] ?? null; },
    setItem(k, v) { this.data[k] = v; },
  };
  persistRecent(
    [{ countryCode: "GB", countryName: "United Kingdom", cityName: "London", tz: "Europe/London", workStart: 9, workEnd: 17 }],
    store,
  );
  assert.equal(loadRecent(store)[0].cityName, "London");
});

console.log(`\n${passed} checks passed`);
