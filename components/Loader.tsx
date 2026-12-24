export default function Loader({ city, country }: { city: string; country: string }) {
  return (
    <div className="loader-wrap" role="status" aria-label="Loading">
      <span
        className="loader-globe logo-globe-wrap relative block overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <span className="logo-globe-strip loader-globe-strip" aria-hidden="true">
          <span className="logo-globe-face" />
          <span className="logo-globe-face" />
        </span>
        <span className="logo-globe-shade" aria-hidden="true" />
      </span>
      <div className="loader-line" aria-hidden="true" />
      <p className="kicker loader-caption" style={{ color: "var(--accent)" }}>
        Reading the almanac for {city}, {country}…
      </p>
    </div>
  );
}
