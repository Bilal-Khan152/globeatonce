"use client";

import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, HourCycle, RootState, setHourCycle } from "@/lib/store";

/**
 * Masthead 12h | 24h segmented switch, styled to the printed-atlas theme:
 * ink border, hard shadow, burnt-orange fill on the active side.
 */
export default function HourCycleToggle() {
  const dispatch = useDispatch<AppDispatch>();
  const cycle = useSelector((s: RootState) => s.prefs.hourCycle);
  // Until the saved choice is read after mount, highlight neither side
  // rather than showing 24h over clocks that are about to switch.
  const ready = useSelector((s: RootState) => s.prefs.ready);

  const options: { value: HourCycle; label: string }[] = [
    { value: "h12", label: "12h" },
    { value: "h23", label: "24h" },
  ];

  return (
    <div
      className="flex border-[1.5px]"
      role="group"
      aria-label="Time format"
      style={{ borderColor: "var(--ink)", boxShadow: "3px 3px 0 var(--shadow)" }}
    >
      {options.map((o) => {
        const active = ready && cycle === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => dispatch(setHourCycle(o.value))}
            className="font-mono-d px-3.5 py-2 text-xs font-bold tracking-widest cursor-pointer select-none transition-colors duration-150 ease-out"
            style={{
              background: active ? "var(--accent)" : "var(--paper-card)",
              color: active ? "var(--paper-card)" : "var(--ink)",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
