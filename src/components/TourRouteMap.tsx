import { INDONESIA_PATH, MAP_HEIGHT, MAP_WIDTH } from "@/data/map-outline";
import type { TourMapRoute, TourRouteStop } from "@/data/tour-routes";

/**
 * Per-tour route map: the archipelago outline cropped to the area the tour
 * covers, with one coloured line per route variant. Stop labels are placed so
 * that they do not overlap each other, and never drawn outside the visible box.
 */

const LON_MIN = 94.5;
const LON_MAX = 141.5;
const LAT_MIN = -11.5;
const LAT_MAX = 6.5;

/** Width the map is usually rendered at; sizes are tuned for this, in CSS px. */
const RENDER_WIDTH = 720;
/** Narrowest window the map zooms to (SVG units): keeps a tight cluster legible. */
const MIN_VIEW_WIDTH = 100;
const ASPECT = 2.2;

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
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  // Padding grows with the spread so long routes are not pressed against the edge.
  const pad = clamp(Math.max(spanX, spanY) * 0.18, 5, 40);

  let w = Math.max(spanX + pad * 2, MIN_VIEW_WIDTH);
  let h = Math.max(spanY + pad * 2, MIN_VIEW_WIDTH / ASPECT);
  if (w / h > ASPECT) h = w / ASPECT;
  else w = h * ASPECT;
  if (w > MAP_WIDTH) {
    w = MAP_WIDTH;
    h = w / ASPECT;
  }
  if (h > MAP_HEIGHT) {
    h = MAP_HEIGHT;
    w = h * ASPECT;
  }
  const x = clamp((Math.min(...xs) + Math.max(...xs)) / 2 - w / 2, 0, MAP_WIDTH - w);
  const y = clamp((Math.min(...ys) + Math.max(...ys)) / 2 - h / 2, 0, MAP_HEIGHT - h);
  return { x, y, w, h };
}

type Box = { x1: number; y1: number; x2: number; y2: number };

const overlaps = (a: Box, b: Box) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Rough rendered width of a label in SVG units (600-weight sans, ~0.56em per glyph). */
const textWidth = (name: string, fontSize: number) => name.length * fontSize * 0.56;

/**
 * Places each stop label on the first side of its marker that neither overlaps
 * a previous label nor leaves the view box. Falls back to the least-bad
 * candidate so a dense cluster still shows every name.
 */
function placeLabels(points: { x: number; y: number; name: string }[], view: { x: number; y: number; w: number; h: number }, fontSize: number) {
  const occupied: Box[] = [];
  const inset = fontSize * 0.15;
  const left = view.x + inset;
  const right = view.x + view.w - inset;
  const top = view.y + inset;
  const bottom = view.y + view.h - inset;
  const gap = fontSize * 0.45;

  return points.map((p) => {
    const width = textWidth(p.name, fontSize);
    const nearRightEdge = p.x + width + gap > right;
    const nearLeftEdge = p.x - width - gap < left;
    const anchorEnd = nearRightEdge && !nearLeftEdge;

    const candidates: { x: number; y: number; anchor: "start" | "end" | "middle"; box: Box }[] = [];
    // Breathing room around each label so neighbours never sit flush against it.
    const gutterX = fontSize * 0.3;
    const gutterY = fontSize * 0.12;
    const add = (x: number, baseline: number, anchor: "start" | "end" | "middle", w = width) => {
      const x1 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      candidates.push({
        x,
        y: baseline,
        anchor,
        box: {
          x1: x1 - gutterX,
          y1: baseline - fontSize * 0.8,
          x2: x1 + w + gutterX,
          y2: baseline + fontSize * 0.22 + gutterY,
        },
      });
    };

    // Preferred side: away from the nearest horizontal edge.
    const sides: ("right" | "left")[] = anchorEnd ? ["left", "right"] : ["right", "left"];
    for (const side of sides) {
      const x = side === "right" ? p.x + gap : p.x - gap;
      const anchor = side === "right" ? "start" : "end";
      add(x, p.y + fontSize * 0.35, anchor);            // beside the marker
      add(x, p.y - fontSize * 0.45, anchor);            // beside, raised
      add(x, p.y + fontSize * 1.15, anchor);            // beside, lowered
      add(x, p.y - fontSize * 1.35, anchor);            // beside, higher
      add(x, p.y + fontSize * 2.05, anchor);            // beside, lower
    }
    add(p.x, p.y - gap - fontSize * 0.1, "middle");      // above
    add(p.x, p.y + gap + fontSize * 0.9, "middle");      // below

    const inside = candidates.filter((c) => c.box.x1 >= left && c.box.x2 <= right && c.box.y1 >= top && c.box.y2 <= bottom);
    // With no free slot, take the candidate that clears the most neighbours.
    const score = (c: (typeof candidates)[number]) => occupied.filter((o) => overlaps(c.box, o)).length;
    const free = inside.find((c) => score(c) === 0);
    const chosen = free ?? inside.sort((a, b) => score(a) - score(b))[0] ?? candidates[0];
    occupied.push(chosen.box);
    return { x: chosen.x, y: chosen.y, anchor: chosen.anchor, name: p.name };
  });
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
  // Sizes are ratios of the view box, so a zoomed-in route keeps the same
  // on-screen weight and label size as a country-wide one.
  const stroke = (view.w / RENDER_WIDTH) * 3;
  const marker = (view.w / RENDER_WIDTH) * 5.5;
  const fontSize = (view.w / RENDER_WIDTH) * 12.5;
  const stops = uniqueStops(routes);
  const labels = placeLabels(
    stops.map((s) => ({ ...project(s.lng, s.lat), name: s.name })),
    view,
    fontSize,
  );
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

          {/* White casings first, so a later route's casing never erases an earlier line. */}
          {routes.map((route, ri) => {
            const d = routePath(route.stops.map((s) => project(s.lng, s.lat)));
            return d ? (
              <path
                key={`casing-${ri}`}
                d={d}
                fill="none"
                stroke="#ffffff"
                strokeWidth={stroke * 2.2}
                strokeLinecap="round"
                opacity="0.9"
              />
            ) : null;
          })}
          {routes.map((route, ri) => {
            const d = routePath(route.stops.map((s) => project(s.lng, s.lat)));
            return d ? (
              <path
                key={`line-${ri}`}
                d={d}
                fill="none"
                stroke={route.colour}
                strokeWidth={stroke}
                strokeLinecap="round"
              />
            ) : null;
          })}
          {routes.map((route, ri) =>
            route.stops.map((stop, i) => {
              const p = project(stop.lng, stop.lat);
              return (
                <circle
                  key={`${ri}-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={marker}
                  fill="#ffffff"
                  stroke={route.colour}
                  strokeWidth={stroke * 0.85}
                />
              );
            }),
          )}

          {labels.map((l) => (
            <text
              key={`${l.name}-${l.x}-${l.y}`}
              x={l.x}
              y={l.y}
              textAnchor={l.anchor}
              fontSize={fontSize}
              fontWeight="600"
              fill="#14201a"
              stroke="#ffffff"
              strokeWidth={fontSize * 0.3}
              paintOrder="stroke"
              className="select-none"
            >
              {l.name}
            </text>
          ))}
        </svg>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {routes.map((route, ri) => (
          <div key={`${route.colour}-${ri}`} className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: route.colour }} />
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
