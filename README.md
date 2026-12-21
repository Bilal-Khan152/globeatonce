# Globe At Once

Before you message them, know their time.

Globe At Once is one page for the time, date, holidays, working hours,
best time to call, and money of any place in the world. Pick a country
and city, compare it with your place, and see the whole answer in one
glance.

Live site: https://globeatonce.vercel.app

## Why it exists

Working with people in other countries, the same small mistakes are
easy to make. Messaging someone at what turns out to be 3 in the
morning for them. Booking a call on their public holiday. A weekly
call that suddenly moves an hour because their clock changed.

The answers existed, but they were scattered across old pages, one fact
at a time. Globe At Once puts them together: is now a good time to
reach this person?

## What it does

- Live clock and date for 214 countries and 305 cities
- The gap from your place, and a plain status: working, off work,
  weekend, or likely asleep
- Weekend days and typical working hours for each country, editable
  per person
- Public holidays, long weekends, and the next clock change, each
  ready to add to your calendar
- Best time to call, for two places or a group of up to five people
- Compare up to six places side by side, or save your regular places
  and see them all live on one screen
- A future date check, so you can plan a call or a delivery date
- Money and facts together: a live currency converter beside the
  capital, language, currency, and calling code
- Share links that open straight on a place, and city pair pages like
  Lahore to New York
- Light and dark mode, 12 hour and 24 hour clocks

It is free to use, with no account and no sign-up. Your saved places
stay in your own browser.

## Run it on your computer

You need Node.js 18 or newer.

```bash
git clone https://github.com/Bilal-Khan152/globeatonce.git
cd globeatonce
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

## Contribute

Globe At Once is open source. Anyone can contribute: fix data, add
cities, improve the design, or report a bug. Feature suggestions are
welcome too: open an issue and explain the real problem the feature
solves.

Read the [contribution guide](CONTRIBUTING.md) first. It explains
every step in simple words.

One rule matters most: never fake data. If data is missing, the page
says so. An honest empty state is always better than a made up answer.

## Stack

Next.js with the App Router and TypeScript, Redux Toolkit, Tailwind
CSS, and Ant Design for the form controls. The design is meant to feel
like a printed time atlas: cream paper, serif headings, mono clocks,
and ticket stub cards. Dark mode keeps the same printed feel at night.

## Made by

Muhammad Bilal, a software engineer from Lahore, Pakistan.
Visit his website: https://muhammad-bilal-engineer.vercel.app/
