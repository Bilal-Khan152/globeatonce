export default function Loader({ city, country }: { city: string; country: string }) {
  return (
    <div className="loader-wrap" role="status" aria-label="Loading">
      <div className="loader-globe-stage" aria-hidden="true">
        <span className="loader-globe logo-globe-wrap relative block overflow-hidden rounded-full">
          <span className="logo-globe-strip loader-globe-strip">
            <span className="logo-globe-face" />
            <span className="logo-globe-face" />
          </span>
          <span className="logo-globe-shade loader-globe-shade" />
        </span>
        <span className="loader-globe-ground" />
      </div>
      <div className="loader-line" aria-hidden="true" />
      <p className="kicker loader-caption" style={{ color: "var(--accent)" }}>
        Reading the almanac for {city}, {country}…
      </p>
    </div>
  );
}
