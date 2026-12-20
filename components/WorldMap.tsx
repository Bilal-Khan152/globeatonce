"use client";

import { useEffect, useState } from "react";

/* Dotted world map drawn from compact continent outlines.
   A regular lon/lat grid is tested against rough land polygons and
   island ellipses, so the map is generated in code with no image
   file and no external fetch. */

type LonLat = [number, number];

const POLYGONS: LonLat[][] = [
  // North and Central America
  [
    [-168, 66], [-140, 70], [-125, 71], [-110, 68], [-95, 69], [-85, 66],
    [-80, 73], [-75, 72], [-65, 60], [-55, 52], [-65, 45], [-70, 42],
    [-74, 40], [-76, 35], [-80, 32], [-81, 26], [-84, 30], [-89, 30],
    [-94, 29], [-97, 26], [-97, 22], [-94, 18], [-90, 21], [-87, 21],
    [-88, 16], [-83, 9], [-79, 9], [-83, 15], [-87, 13], [-92, 15],
    [-97, 16], [-102, 18], [-105, 20], [-110, 24], [-114, 29], [-117, 33],
    [-122, 37], [-124, 46], [-130, 54], [-145, 60], [-158, 58], [-165, 60],
  ],
  // Greenland
  [[-58, 64], [-45, 60], [-32, 68], [-22, 70], [-25, 76], [-40, 80], [-55, 76], [-58, 70]],
  // South America
  [
    [-79, 9], [-72, 12], [-64, 10], [-52, 5], [-44, -3], [-35, -8],
    [-39, -13], [-40, -22], [-48, -26], [-52, -33], [-58, -39], [-62, -41],
    [-65, -45], [-68, -50], [-68, -55], [-71, -54], [-74, -50], [-73, -44],
    [-73, -37], [-71, -30], [-70, -20], [-70, -18], [-75, -15], [-79, -8],
    [-81, -4], [-80, 1], [-77, 4],
  ],
  // Africa
  [
    [-6, 35], [10, 37], [20, 32], [30, 31], [35, 28], [38, 22], [40, 15],
    [43, 12], [48, 11], [51, 12], [48, 5], [42, -2], [40, -10], [39, -18],
    [35, -24], [32, -29], [28, -33], [20, -35], [17, -32], [15, -27],
    [13, -18], [13, -12], [9, -1], [9, 4], [4, 6], [-2, 5], [-8, 5],
    [-13, 8], [-17, 15], [-17, 21], [-15, 27], [-10, 31],
  ],
  // Madagascar
  [[44, -16], [49, -13], [50, -18], [47, -24], [45, -25], [44, -20]],
  // Europe and Asia as one landmass
  [
    [-9, 37], [-9, 43], [-2, 48], [0, 50], [3, 53], [7, 54], [8, 57],
    [10, 59], [5, 60], [5, 62], [10, 65], [14, 67], [18, 69], [25, 71],
    [35, 68], [50, 69], [68, 70], [85, 73], [105, 77], [125, 72],
    [145, 72], [162, 70], [178, 66], [170, 60], [158, 52], [142, 50],
    [140, 40], [135, 35], [129, 33], [122, 31], [120, 25], [110, 20],
    [108, 12], [103, 6], [100, 8], [98, 15], [92, 16], [89, 22], [86, 20],
    [80, 13], [77, 8], [72, 20], [66, 25], [61, 25], [57, 27], [56, 26],
    [59, 22], [55, 17], [45, 12], [43, 12], [39, 20], [35, 28], [34, 31],
    [36, 36], [30, 36], [27, 37], [23, 36], [19, 40], [15, 38], [12, 44],
    [7, 44], [3, 43], [0, 39], [-2, 37],
  ],
  // Britain
  [[-5, 50], [-3, 53], [-5, 55], [-3, 58], [-1, 57], [0, 53], [1, 51]],
  // Japan
  [[130, 31], [133, 34], [137, 35], [140, 36], [141, 40], [142, 44], [140, 42], [139, 38], [135, 34], [131, 33]],
  // Australia
  [
    [113, -22], [114, -28], [115, -34], [118, -35], [124, -33], [130, -32],
    [136, -35], [140, -38], [145, -38], [150, -37], [153, -30], [153, -25],
    [151, -24], [149, -20], [146, -19], [143, -15], [142, -11], [141, -13],
    [136, -12], [135, -15], [132, -11], [130, -13], [126, -14], [122, -17],
    [118, -20], [114, -21],
  ],
  // New Zealand
  [[167, -45], [171, -42], [174, -39], [176, -38], [174, -41], [170, -44], [168, -47]],
];

/* Island groups as ellipses: centre lon, centre lat, radius lon, radius lat */
const ISLANDS: [number, number, number, number][] = [
  [102, 0, 6, 3], // Sumatra
  [108, -7, 6, 2], // Java
  [114, 1, 5, 4], // Borneo
  [120, -2, 3, 3], // Sulawesi
  [141, -4, 8, 3], // New Guinea
  [122, 13, 3, 5], // Philippines
  [80, 8, 2, 2], // Sri Lanka area
  [-19, 65, 4, 2], // Iceland
  [-77, 21, 4, 2], // Cuba
];

const LON_MIN = -172;
const LON_MAX = 182;
const LAT_TOP = 78;
const LAT_BOTTOM = -58;
const STEP = 2.6;

function insidePolygon(lon: number, lat: number, poly: LonLat[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  if (POLYGONS.some((p) => insidePolygon(lon, lat, p))) return true;
  return ISLANDS.some(
    ([cx, cy, rx, ry]) => ((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 <= 1,
  );
}

const DOTS: { x: number; y: number }[] = [];
for (let lat = LAT_TOP; lat >= LAT_BOTTOM; lat -= STEP) {
  for (let lon = LON_MIN; lon <= LON_MAX; lon += STEP) {
    if (isLand(lon, lat)) {
      DOTS.push({
        x: ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 100,
        y: ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * 100,
      });
    }
  }
}

type City = {
  name: string;
  zone: string;
  lon: number;
  lat: number;
  labelClass: string;
};

const CITIES: City[] = [
  { name: "New York", zone: "America/New_York", lon: -74, lat: 40.7, labelClass: "translate-x-1 translate-y-1 lg:-translate-x-[110%]" },
  { name: "London", zone: "Europe/London", lon: -0.1, lat: 51.5, labelClass: "-translate-x-[112%] -translate-y-[150%]" },
  { name: "Dubai", zone: "Asia/Dubai", lon: 55.3, lat: 25.2, labelClass: "-translate-x-1/2 translate-y-5" },
  { name: "Lahore", zone: "Asia/Karachi", lon: 74.3, lat: 31.5, labelClass: "translate-x-2 translate-y-1" },
  { name: "Tokyo", zone: "Asia/Tokyo", lon: 139.7, lat: 35.7, labelClass: "-translate-x-[104%] -translate-y-[170%]" },
  { name: "Sydney", zone: "Australia/Sydney", lon: 151.2, lat: -33.9, labelClass: "-translate-x-[104%] translate-y-1" },
];

function cityPos(c: City) {
  return {
    left: `${((c.lon - LON_MIN) / (LON_MAX - LON_MIN)) * 100}%`,
    top: `${((LAT_TOP - c.lat) / (LAT_TOP - LAT_BOTTOM)) * 100}%`,
  };
}

function timeIn(zone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: zone,
  }).format(now);
}

export default function WorldMap() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <figure className="w-full" aria-label="World map with live times for New York, London, Dubai, Lahore, Tokyo and Sydney">
      <div className="relative w-full" style={{ aspectRatio: "354 / 136" }}>
        <svg
          viewBox="0 0 100 38.4"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          {DOTS.map((d, i) => (
            <circle
              key={i}
              cx={d.x}
              cy={(d.y / 100) * 38.4}
              r="0.42"
              fill="var(--ink)"
              opacity="0.5"
            />
          ))}
        </svg>
        {CITIES.map((c) => (
          <div key={c.name} className="absolute" style={cityPos(c)}>
            <span className="relative block h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--paper)] bg-[var(--accent)]">
              <span className="absolute inset-0 rounded-full bg-[var(--accent)] opacity-40 motion-safe:animate-ping" />
            </span>
            <span
              className={`absolute left-0 top-0 whitespace-nowrap border px-1.5 py-0.5 text-[10px] leading-tight sm:px-2 sm:text-[11px] ${c.labelClass}`}
              style={{
                borderColor: "var(--ink)",
                background: "var(--paper-card)",
                boxShadow: "2px 2px 0 var(--shadow)",
              }}
            >
              <span className="font-bold">{c.name}</span>{" "}
              <span className="font-mono-d">{now ? timeIn(c.zone, now) : "--:--"}</span>
            </span>
          </div>
        ))}
      </div>
      <figcaption className="kicker mt-3 text-center" style={{ color: "var(--accent)" }}>
        Live times, right now
      </figcaption>
    </figure>
  );
}
