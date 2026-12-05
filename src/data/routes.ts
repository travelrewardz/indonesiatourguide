/** Curated multi-destination routes shown on the destinations map. */

export type RouteStop = {
  slug: string;
  name: string;
  lon: number;
  lat: number;
  /** Optional label placement tweaks for the SVG map. */
  label?: { dx?: number; dy?: number; anchor?: "start" | "middle" | "end" };
  hideLabel?: boolean;
};

export type SuggestedRoute = {
  id: string;
  title: string;
  description: string;
  days: number;
  colour: string;
  stops: RouteStop[];
};

const STOPS: Record<string, RouteStop> = {
  jakarta: { slug: "jakarta", name: "Jakarta", lon: 106.8456, lat: -6.2088, label: { dx: -10, dy: -8, anchor: "end" } },
  bandung: { slug: "bandung", name: "Bandung", lon: 107.6191, lat: -6.9175, hideLabel: true },
  yogyakarta: { slug: "yogyakarta", name: "Yogyakarta", lon: 110.3688, lat: -7.7971, label: { dx: -9, dy: 2, anchor: "end" } },
  bromo: { slug: "bromo", name: "Bromo", lon: 112.953, lat: -7.9425, label: { dx: 2, dy: -10, anchor: "middle" } },
  ijen: { slug: "ijen", name: "Ijen", lon: 114.242, lat: -8.0583, label: { dx: 6, dy: 12 } },
  bali: { slug: "bali", name: "Bali", lon: 115.2625, lat: -8.5069, label: { dx: 8, dy: 20 } },
  lombok: { slug: "lombok", name: "Lombok", lon: 116.1167, lat: -8.5833, label: { dx: 14, dy: -6 } },
  gili: { slug: "gili-islands", name: "Gili Islands", lon: 116.04, lat: -8.35, hideLabel: true },
  komodo: { slug: "komodo", name: "Komodo", lon: 119.48, lat: -8.55, hideLabel: true },
  labuanBajo: { slug: "labuan-bajo", name: "Labuan Bajo", lon: 119.8877, lat: -8.4966, hideLabel: true },
  flores: { slug: "flores", name: "Flores", lon: 121.0794, lat: -8.6573, label: { dx: 8, dy: 2 } },
  sulawesi: { slug: "sulawesi", name: "Sulawesi", lon: 119.4327, lat: -5.1477, label: { dx: 8, dy: 4 } },
  toraja: { slug: "toraja", name: "Toraja", lon: 119.904, lat: -2.9701, label: { dx: 8, dy: -2 } },
  sumatra: { slug: "sumatra", name: "Sumatra", lon: 98.6722, lat: 3.5952, label: { dx: 10, dy: 2 } },
  rajaAmpat: { slug: "raja-ampat", name: "Raja Ampat", lon: 130.0, lat: -0.5, label: { dx: 8, dy: -6 } },
  papua: { slug: "papua", name: "Papua", lon: 140.7167, lat: -2.5333, label: { dx: -8, dy: 16, anchor: "end" } },
};

export const SUGGESTED_ROUTES: SuggestedRoute[] = [
  {
    id: "java-bali",
    title: "Java & Bali Classics",
    description: "Temples at dawn, volcano sunrises and the rice terraces of Ubud — the classic overland introduction.",
    days: 10,
    colour: "#0e6b40",
    stops: [STOPS.jakarta, STOPS.bandung, STOPS.yogyakarta, STOPS.bromo, STOPS.ijen, STOPS.bali],
  },
  {
    id: "komodo-flores",
    title: "Komodo & Flores Sailing",
    description: "From Lombok's Gilis to the dragon islands, sleeping on deck under the Milky Way.",
    days: 8,
    colour: "#2563eb",
    stops: [STOPS.bali, STOPS.lombok, STOPS.gili, STOPS.komodo, STOPS.labuanBajo, STOPS.flores],
  },
  {
    id: "sulawesi-toraja",
    title: "Sulawesi & Toraja",
    description: "Coffee highlands, cliff-carved burial sites and the slow rhythm of Toraja country.",
    days: 6,
    colour: "#7c3aed",
    stops: [STOPS.bali, STOPS.sulawesi, STOPS.toraja],
  },
  {
    id: "sumatra-raja-ampat",
    title: "Sumatra & Raja Ampat",
    description: "Orangutans, the world's richest reefs and stone-age valleys — for travellers who want the far edge.",
    days: 14,
    colour: "#e05a33",
    stops: [STOPS.sumatra, STOPS.jakarta, STOPS.rajaAmpat, STOPS.papua],
  },
];
