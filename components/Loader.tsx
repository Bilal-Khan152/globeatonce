export default function Loader({ city, country }: { city: string; country: string }) {
  return (
    <div className="loader-wrap py-16" role="status" aria-label="Loading">
      {/*
        Orrery geometry: one shared center (100, 100) in a 200x200 viewBox.
        Outer circle r=96, dashed orbit r=72, inner orbit r=46, crosshairs
        through the center, hand pivoting on the center, and each orbiting
        dot placed exactly on its orbit path (dot centers at y = 100 - r).
        Rotating groups turn around the same center via CSS transform-origin.
      */}
      <svg className="orrery" viewBox="0 0 200 200" aria-hidden>
        <circle className="orrery-shadow" cx="105" cy="105" r="96" />
        <circle className="orrery-face" cx="100" cy="100" r="96" />
        <line className="orrery-cross" x1="100" y1="4" x2="100" y2="196" />
        <line className="orrery-cross" x1="4" y1="100" x2="196" y2="100" />
        <circle className="orrery-orbit-path" cx="100" cy="100" r="72" />
        <circle className="orrery-orbit-path orrery-orbit-path-inner" cx="100" cy="100" r="46" />
        <g className="orrery-hand">
          <line x1="100" y1="100" x2="100" y2="20" />
        </g>
        <g className="orrery-spin">
          <circle className="orrery-dot" cx="100" cy="28" r="8" />
        </g>
        <g className="orrery-spin-rev">
          <circle className="orrery-dot-inner" cx="100" cy="54" r="6" />
        </g>
        <circle className="orrery-sun" cx="100" cy="100" r="11" />
      </svg>
      <div className="flip-digits" aria-hidden>
        <span>09</span><span>:</span><span>41</span><span>PM</span>
      </div>
      <div className="loader-line" />
      <p className="kicker loader-caption" style={{ color: "var(--accent)" }}>
        Reading the almanac for {city}, {country}…
      </p>
    </div>
  );
}
