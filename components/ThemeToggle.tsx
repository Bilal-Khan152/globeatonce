"use client";

import { useEffect, useState } from "react";
import { useThemeMode } from "@/app/providers";

/**
 * Masthead dark/light switch, styled like the 12h|24h toggle beside it:
 * ink border, hard shadow, sun in light mode, moon in dark mode.
 */
export default function ThemeToggle() {
  const { mode, toggle } = useThemeMode();
  // The real mode is known only in the browser (saved choice / system
  // preference); render a neutral moon until mounted to avoid a
  // hydration markup mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dark = mounted && mode === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      title={dark ? "Light mode" : "Dark mode"}
      className="flex h-[30px] w-[34px] cursor-pointer items-center justify-center border-[1.5px]"
      style={{
        borderColor: "var(--ink)",
        background: "var(--paper-card)",
        color: "var(--ink)",
        boxShadow: "3px 3px 0 var(--shadow)",
      }}
    >
      {dark ? (
        /* sun */
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        /* moon */
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M20.6 14.2A8.5 8.5 0 0 1 9.8 3.4a.6.6 0 0 0-.8-.8 10.5 10.5 0 1 0 12.4 12.4.6.6 0 0 0-.8-.8Z" />
        </svg>
      )}
    </button>
  );
}
