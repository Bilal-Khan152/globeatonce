export default function Loader({ city, country }: { city: string; country: string }) {
  return (
    <div className="loader-wrap py-16" role="status" aria-label="Loading">
      <div className="orrery">
        <div className="hand" />
        <div className="ring" />
        <div className="orbit"><i /></div>
        <div className="orbit2"><i /></div>
        <div className="sun" />
      </div>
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
