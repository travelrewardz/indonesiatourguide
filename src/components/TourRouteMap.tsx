import { INDONESIA_PATH, MAP_HEIGHT, MAP_WIDTH } from "@/data/map-outline";
import type { TourMapRoute, TourRouteStop } from "@/data/tour-routes";

/**
 * Per-tour route map: the archipelago outline cropped to the area the tour
 * covers, with one coloured line per route variant.
 */

const LON_MIN = 94.5;
const LON_MAX = 141.5;
const LAT_MIN = -11.5;
const LAT_MAX = 6.5;

function project(lng: number, lat: number) {
  return {
    x: ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_WIDTH,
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Frames the stops in a landscape window that stays inside the map canvas. */
function viewboxFor(points: { x: number; y: number }[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 34;

  let w = Math.max(Math.max(...xs) - Math.min(...xs) + pad * 2, 420);
  let h = Math.max(Math.max(...ys) - Math.min(...ys) + pad * 2, 190);
  let x = (Math.min(...xs) + Math.max(...xs)) / 2 - w / 2;
  let y = (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2;

  // Keep a readable landscape shape whatever the stop spread is.
  const aspect = 1.95;
  if (w / h > aspect) {
    h = w / aspect;
  } else {
    w = h * aspect;
  }
  if (w > MAP_WIDTH) {
    w = MAP_WIDTH;
    h = w / aspect;
  }
  if (h > MAP_HEIGHT) {
    h = MAP_HEIGHT;
    w = h * aspect;
  }
  x = clamp(x, 0, MAP_WIDTH - w);
  y = clamp(y, 0, MAP_HEIGHT - h);
  return { x, y, w, h };
}

function uniqueStops(routes: TourMapRoute[]): TourRouteStop[] {
  const seen = new Set<string>();
  const stops: TourRouteStop[] = [];
  for (const route of routes) {
    for (const stop of route.stops) {
      const key = `${stop.name}@${stop.lat},${stop.lng}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stops.push(stop);
    }
  }
  return stops;
}

export default function TourRouteMap({ routes, label }: { routes: TourMapRoute[]; label: string }) {
  const allPoints = routes.flatMap((route) => route.stops.map((s) => project(s.lng, s.lat)));
  if (!allPoints.length) return null;

  const view = viewboxFor(allPoints);
  const stroke = clamp(view.w * 0.0042, 1.8, 4.2);
  const marker = clamp(view.w * 0.0072, 3.2, 7);
  const fontSize = clamp(view.w * 0.016, 11, 19);
  const stops = uniqueStops(routes);
  const routeSummary = routes.map((r) => `${r.name}: ${r.stops.map((s) => s.name).join(" → ")}`).join(". ");

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#eef4f6]">
        <svg
          viewBox={`${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`}
          role="img"
          aria-label={`Route map for ${label}`}
          className="block h-auto w-full"
        >
          <title>{`Route map for ${label}`}</title>
          <desc>{routeSummary}</desc>

          <rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="#eef4f6" />
          <path
            d={INDONESIA_PATH}
            fill="#dde8dd"
            stroke="#b9cbb9"
            strokeWidth={stroke * 0.35}
            strokeLinejoin="round"
          />

          {routes.map((route, ri) => {
            const points = route.stops.map((s) => project(s.lng, s.lat));
            const d = routePath(points);
            return (
              <g key={`${route.colour}-${ri}`}>
                {d && (
                  <>
                    <path d={d} fill="none" stroke="#ffffff" strokeWidth={stroke * 2.4} strokeLinecap="round" opacity="0.9" />
                    <path d={d} fill="none" stroke={route.colour} strokeWidth={stroke} strokeLinecap="round" />
                  </>
                )}
                {points.map((p, i) => (
                  <circle
                    key={`${ri}-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r={marker}
                    fill="#ffffff"
                    stroke={route.colour}
                    strokeWidth={stroke * 0.85}
                  />
                ))}
              </g>
            );
          })}

          {stops.map((stop) => {
            const { x, y } = project(stop.lng, stop.lat);
            const anchorEnd = x > view.x + view.w * 0.78;
            const dy = y > view.y + view.h - fontSize * 2 ? -fontSize * 0.7 : fontSize * 1.1;
            return (
              <text
                key={`${stop.name}-${stop.lat}-${stop.lng}`}
                x={x + (anchorEnd ? -marker - 3 : marker + 3)}
                y={y + dy}
                textAnchor={anchorEnd ? "end" : "start"}
                fontSize={fontSize}
                fontWeight="600"
                fill="#14201a"
                stroke="#ffffff"
                strokeWidth={fontSize * 0.28}
                paintOrder="stroke"
                className="select-none"
              >
                {stop.name}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {routes.map((route, ri) => (
          <div key={`${route.colour}-${ri}`} className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: route.colour }} />
              {route.name}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-gray-600">
              {route.stops.map((stop, i) => (
                <span key={`${stop.name}-${i}`} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-gray-400">→</span>}
                  {stop.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
