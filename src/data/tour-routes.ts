/** Supplier-authored route data, shared by the tour editor and the public tour page. */

export type TourRouteStop = { name: string; lat: number; lng: number };
export type TourMapRoute = { name: string; colour: string; stops: TourRouteStop[] };

/** Default palette — one colour per route variant. */
export const ROUTE_COLOURS = ["#0e6b40", "#2563eb", "#7c3aed", "#e05a33", "#0891b2", "#b45309"];

/** Approximate centre points for the catalogue's destination slugs. */
export const DESTINATION_COORDS: Record<string, TourRouteStop> = {
  bali: { name: "Bali", lat: -8.5069, lng: 115.2625 },
  java: { name: "Java", lat: -7.5, lng: 111.0 },
  yogyakarta: { name: "Yogyakarta", lat: -7.7971, lng: 110.3688 },
  bromo: { name: "Bromo", lat: -7.9425, lng: 112.953 },
  ijen: { name: "Ijen", lat: -8.0583, lng: 114.242 },
  "east-java": { name: "East Java", lat: -7.9, lng: 112.7 },
  jakarta: { name: "Jakarta", lat: -6.2088, lng: 106.8456 },
  bandung: { name: "Bandung", lat: -6.9175, lng: 107.6191 },
  sulawesi: { name: "Sulawesi", lat: -5.1477, lng: 119.4327 },
  toraja: { name: "Toraja", lat: -2.9701, lng: 119.904 },
  "labuan-bajo": { name: "Labuan Bajo", lat: -8.4966, lng: 119.8877 },
  flores: { name: "Flores", lat: -8.6573, lng: 121.0794 },
  komodo: { name: "Komodo", lat: -8.55, lng: 119.48 },
  lombok: { name: "Lombok", lat: -8.5833, lng: 116.1167 },
  "gili-islands": { name: "Gili Islands", lat: -8.35, lng: 116.04 },
  "nusa-penida": { name: "Nusa Penida", lat: -8.7467, lng: 115.5278 },
  "raja-ampat": { name: "Raja Ampat", lat: -0.5, lng: 130.0 },
  sumatra: { name: "Sumatra", lat: 3.5952, lng: 98.6722 },
  papua: { name: "Papua", lat: -2.5333, lng: 140.7167 },
};

/** Stops for the given destination slugs, skipping any without a known centre. */
export function stopsFromDestinations(slugs: string[]): TourRouteStop[] {
  return slugs.flatMap((slug) => {
    const coords = DESTINATION_COORDS[slug];
    return coords ? [{ ...coords }] : [];
  });
}

const isFiniteIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

/** Normalises stored/requested route data; malformed entries are dropped. */
export function parseTourRoutes(value: unknown): TourMapRoute[] {
  if (!Array.isArray(value)) return [];
  const routes: TourMapRoute[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const rawStops = Array.isArray(raw.stops) ? raw.stops : [];
    const stops: TourRouteStop[] = [];
    for (const stop of rawStops) {
      if (!stop || typeof stop !== "object") continue;
      const s = stop as Record<string, unknown>;
      const name = typeof s.name === "string" ? s.name.trim() : "";
      const lat = typeof s.lat === "string" ? Number(s.lat) : s.lat;
      const lng = typeof s.lng === "string" ? Number(s.lng) : s.lng;
      if (!name || !isFiniteIn(lat, -90, 90) || !isFiniteIn(lng, -180, 180)) continue;
      stops.push({ name, lat, lng });
    }
    if (!stops.length) continue;
    const colour =
      typeof raw.colour === "string" && /^#[0-9a-f]{6}$/i.test(raw.colour.trim())
        ? raw.colour.trim()
        : ROUTE_COLOURS[routes.length % ROUTE_COLOURS.length];
    const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : `Route ${routes.length + 1}`;
    routes.push({ name, colour, stops });
  }
  return routes.slice(0, 6);
}

/**
 * When a supplier has not drawn a route yet, fall back to the tour's
 * destinations (or its single pin) so the page still shows a map.
 */
export function fallbackTourRoutes({
  destinationSlugs,
  lat,
  lng,
  label,
}: {
  destinationSlugs: string[];
  lat: number | null;
  lng: number | null;
  label: string;
}): TourMapRoute[] {
  const stops = stopsFromDestinations(destinationSlugs);
  if (stops.length) return [{ name: "Itinerary", colour: ROUTE_COLOURS[0], stops }];
  if (isFiniteIn(lat, -90, 90) && isFiniteIn(lng, -180, 180)) {
    return [{ name: "Itinerary", colour: ROUTE_COLOURS[0], stops: [{ name: label, lat, lng }] }];
  }
  return [];
}
