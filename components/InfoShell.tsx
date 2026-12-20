import Link from "next/link";
import type { ReactNode } from "react";

// Shared shell for the homepage and /privacy: same masthead and
// footer as the rest of the atlas, back button on the left.
export default function InfoShell({
  children,
  showBack = true,
}: {
  children: ReactNode;
  showBack?: boolean;
}) {
  return (
    <main className="min-h-screen px-4 py-5 sm:px-8">
      <div className="mx-auto max-w-[80rem]">
        <header
          className="flex flex-wrap items-center justify-between gap-3 border-b-2 pb-3"
          style={{ borderColor: "var(--ink)" }}
        >
          <Link href="/" className="flex items-center gap-3" aria-label="Globe At Once, back to start">
            <span
              className="logo-globe-wrap relative block h-11 w-11 shrink-0 overflow-hidden rounded-full"
              style={{ boxShadow: "0 0 0 1px var(--rule)" }}
              aria-hidden="true"
            >
              <span className="logo-globe-strip" aria-hidden="true">
                <span className="logo-globe-face" />
                <span className="logo-globe-face" />
              </span>
              <span className="logo-globe-shade" aria-hidden="true" />
            </span>
            <span className="font-serif-d text-3xl font-bold leading-none tracking-tight">
              Globe<span style={{ color: "var(--accent)" }}> At Once</span>
            </span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-2 sm:gap-3">
            <span className="kicker hidden xl:block">Vol. 1 · The World Atlas</span>
            <Link
              href="/"
              className="font-mono-d whitespace-nowrap border px-3 py-1.5 text-xs font-bold uppercase tracking-wider"
              style={{
                borderColor: "var(--ink)",
                background: "var(--paper-card)",
                color: "var(--accent)",
                boxShadow: "2px 2px 0 var(--shadow)",
              }}
            >
              About
            </Link>
          </nav>
        </header>

        {showBack && (
        <div className="mt-5">
          <Link
            href="/app"
            className="inline-block border px-3 py-1.5 text-sm font-semibold"
            style={{
              borderColor: "var(--ink)",
              background: "var(--paper-card)",
              boxShadow: "2px 2px 0 var(--shadow)",
            }}
          >
            ← Back to Globe At Once
          </Link>
        </div>
        )}

        {children}

        <footer className="mt-12">
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
            style={{ borderColor: "var(--rule)" }}
          >
            <span className="kicker">Globe At Once</span>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/" className="kicker underline">
                About
              </Link>
              <Link href="/privacy" className="kicker underline">
                Privacy
              </Link>
              <a
                href="https://muhammad-bilal-engineer.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="kicker underline"
              >
                Made by Muhammad Bilal
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </main>
  );
}
