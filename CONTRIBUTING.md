# Contributing to Globe At Once

Thank you for helping. Globe At Once is open source. Small fixes and
feature suggestions are welcome. You do not need to be an expert. Fixing one wrong holiday date
or one unclear sentence is a real contribution.

## Ways to help

- Fix wrong data, for example a holiday date, a weekend day, or working hours.
- Add a city that is missing.
- Improve the design or make a page easier to read.
- Report a bug with clear steps to see it again.
- Suggest a feature and explain the real problem it solves.

## Run the project on your computer

You need Node.js 18 or newer.

```bash
git clone https://github.com/Bilal-Khan152/globeatonce.git
cd globeatonce
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

Before you send a change, check that the project still builds:

```bash
npm run build
```

## Pick something to work on

1. Look at the open issues on GitHub.
2. Pick one issue and write a short comment that you are working on it.
3. If you found a new problem, open an issue first and describe it in
   simple words. Say what you expected and what happened instead.

## Branch workflow

This rule is for everyone, including the project owner. Please follow
it for every change, small or big.

- `main` is the live branch. It is only for finished, released work.
  Every merge into `main` deploys to the live website automatically,
  so `main` is protected and direct pushes are blocked.
- `dev` is the working branch. All new work joins `dev` first.
- Always create your working branch from `dev`, never from `main`.
- Pull the latest `dev` before you start, so your branch starts fresh.
- Give your branch a clear name, for example `feature/saved-places`,
  `fix/london-holiday-date`, or `docs/contribution-guide`.
- When your work is ready, open a pull request into `dev`.
- After review, the pull request is merged into `dev`.
- For a release, `dev` is merged into `main` with a pull request.
- Please never push directly to `main` or `dev`. Every change goes
  through a working branch and a pull request.

## Make your change

1. Fork the repo on GitHub if you do not have write access. If you do
   have write access, clone the repo directly.
2. Clone the repo or your fork to your computer.
3. Get the latest `dev` and create your branch from it:

```bash
git checkout dev
git pull origin dev
git checkout -b fix/london-holiday-date
```

4. Make your change. Keep it small and focused on one thing.
5. Run the project and check your change with your own eyes.
6. Run `npm run build` and make sure it passes.
7. Commit with a clear message and push your branch:

```bash
git add .
git commit -m "Fix London holiday date"
git push origin fix/london-holiday-date
```

8. Open a pull request into `dev` on GitHub. In the description, say
   what changed and why, in simple words. Add a screenshot if the
   design changed.

## Code style basics

- The project uses Next.js, TypeScript, Tailwind CSS, and Ant Design.
- Follow the style of the file you are editing.
- Keep components small and names clear.
- Write comments only where the reason is not obvious.
- Do not change code that is not part of your fix.

## Data honesty rule

Never fake data. This is the most important rule in this project.

- If data is missing, the page must say so in plain words.
- Do not guess a holiday date, a time zone, or working hours.
- If you add or fix data, say where the correct value comes from in
  your pull request.
- An honest empty state is always better than a made up answer.

## Questions

If you are stuck, open an issue and ask. Simple English is fine here.
Everyone is welcome.
