# Globe At Once

I work with people in other countries, and I kept making the same small mistakes. Messaging someone at what turned out to be 3 in the morning for them. Booking a call on their public holiday. A weekly call that suddenly moved an hour because their clock changed and mine did not.

This is the tool I wanted for that. You give it a country and a city, nothing else, and it lays out the page I actually need: what time it is there right now, whether they are working or asleep, when their weekend falls, their next holidays, when their clock changes next and what that does to the gap between us, and the hours where a call suits both sides.

The name field is only a label for your own list. The country and city do all the work.

## What it does today

- 214 countries and 305 cities to pick from, covering every time zone
- Live local time and date for the city, ticking every second, with the UTC offset and the gap from your own time zone
- A plain status: working, off work, likely asleep, or weekend
- The country's weekend days and typical work hours (you can adjust the hours)
- Public holidays from Nager.Date: whether today is one, the next few with a countdown, and long weekends where the data has them. For the countries Nager.Date returns nothing for (Pakistan, India, the UAE and seven others), holiday data from Google's public holiday calendars is built in as a backup source. If a country has no holiday data yet, the page says so instead of making dates up
- The next clock change, found by scanning the zone's real offset rules, and what the new gap will be after it
- A half-hour strip of the day showing where working hours overlap, plus the overlap times in both zones
- A short almanac entry for the country (capital, currency, languages, calling code), kept in the app as built-in almanac data. Inside the same box, a currency converter shows the selected country's money in your own currency at the live market rate
- A preview of the share wording, converting your hours into their time, plus a real share link that opens straight on that place
- Saved places on one screen, a future-date check, group call time for up to four places, and add-to-calendar for the next holiday and clock change (Google Calendar, Outlook, or an .ics file)
- Light and dark mode, following your system until you pick one

Everything runs in the browser. There is no backend and no account. Times come from the IANA zone data built into the browser, holidays from the free Nager.Date API (with Google public holiday calendar data embedded as a backup for the countries it misses), exchange rates from the free open exchange-rate API at open.er-api.com, and country facts are embedded in the app (the free REST Countries API endpoints were deprecated, so the app no longer depends on them).

Still to do, deliberately left out until the data is right: state-level holidays, alerts before holidays and clock changes, and local events.

## Stack

Next.js (App Router, TypeScript), Redux Toolkit for the selected place, Tailwind CSS, and Ant Design for the form controls, restyled to fit the paper-and-ink look. The design is meant to feel like a printed time atlas — cream paper, serif display type, mono clocks, ticket-stub cards — and dark mode keeps the same printed feel at night: deep ink paper, cream type, the same burnt-orange accent.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.
