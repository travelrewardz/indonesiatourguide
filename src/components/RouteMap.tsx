import Link from "next/link";
import { INDONESIA_PATH, MAP_HEIGHT, MAP_WIDTH } from "@/data/map-outline";
import { SUGGESTED_ROUTES, type RouteStop } from "@/data/routes";

/**
 * Stylised multi-route map: every suggested itinerary gets its own colour,
 * with numbered stops linking through to the destination guides.
 */

const LON_MIN = 94.5;
const LON_MAX = 141.5;
const LAT_MIN = -11.5;
const LAT_MAX = 6.5;

function project(lon: number, lat: number) {
  return {
    x: ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_WIDTH,
    y: ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_HEIGHT,
  };
}

/** Catmull-Rom through the stops, expressed as cubic beziers. */
function routePath(points: { x: number; y: number }[]) {
  if (points.length < 2) return "";
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

const ALL_STOPS = Array.from(
  new Map(SUGGESTED_ROUTES.flatMap((r) => r.stops).map((s) => [s.slug, s])).values(),
);

function StopLabel({ stop }: { stop: RouteStop }) {
  if (stop.hideLabel) return null;
  const { x, y } = project(stop.lon, stop.lat);
  const dx = stop.label?.dx ?? 8;
  const dy = stop.label?.dy ?? 4;
  return (
    <text
      x={x + dx}
      y={y + dy}
      textAnchor={stop.label?.anchor ?? "start"}
      fontSize="15"
      fontWeight="600"
      fill="#14201a"
      stroke="#ffffff"
      strokeWidth="4"
      paintOrder="stroke"
      className="select-none"
    >
      {stop.name}
    </text>
  );
}

export default function RouteMap() {
  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-sand-50 p-2 sm:p-3">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-labelledby="route-map-title route-map-desc"
          className="h-auto w-full min-w-[680px]"
        >
          <title id="route-map-title">Suggested multi-destination routes across Indonesia</title>
          <desc id="route-map-desc">
            A map of the Indonesian archipelago with four coloured routes: Java and Bali, Komodo and Flores,
            Sulawesi and Toraja, and Sumatra and Raja Ampat.
          </desc>

          <rect width={MAP_WIDTH} height={MAP_HEIGHT} rx="18" fill="#eef4f6" />
          <path d={INDONESIA_PATH} fill="#dde8dd" stroke="#b9cbb9" strokeWidth="1.2" strokeLinejoin="round" />

          {SUGGESTED_ROUTES.map((route) => {
            const points = route.stops.map((s) => project(s.lon, s.lat));
            const d = routePath(points);
            return (
              <g key={route.id}>
                <path d={d} fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" opacity="0.85" />
                <path d={d} fill="none" stroke={route.colour} strokeWidth="3.6" strokeLinecap="round" />
                {points.map((p, i) => (
                  <circle
                    key={`${route.id}-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r="3.4"
                    fill={route.colour}
                    stroke="#ffffff"
                    strokeWidth="1.6"
                  />
                ))}
              </g>
            );
          })}

          {ALL_STOPS.map((stop) => {
            const { x, y } = project(stop.lon, stop.lat);
            return (
              <g key={stop.slug}>
                <circle cx={x} cy={y} r="6.6" fill="#ffffff" stroke="#14201a" strokeWidth="2.2" />
                <StopLabel stop={stop} />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {SUGGESTED_ROUTES.map((route) => (
          <div
            key={route.id}
            className="rounded-xl border border-gray-200 border-t-[3px] bg-white p-4"
            style={{ borderTopColor: route.colour }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: route.colour }} />
                {route.title}
              </h3>
              <span className="shrink-0 text-xs font-medium text-gray-500">{route.days} days</span>
            </div>
            <p className="mt-1 text-xs leading-5 text-gray-600">{route.description}</p>
            <ol className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
              {route.stops.map((stop, i) => (
                <li key={stop.slug} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-gray-400">→</span>}
                  <Link
                    href={`/destinations/${stop.slug}`}
                    className="font-medium text-brand-700 hover:underline"
                  >
                    {stop.name}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-500">
        Each route is a starting point — every itinerary can be run privately, shortened or extended.
      </p>
    </div>
  );
}
