export interface LiveMapReport {
  id: string;
  kind: "lost" | "found";
  title: string;
  area: string;
  lat: number;
  lng: number;
  createdAt: string;
  imageUrl?: string | null;
}

/**
 * Privacy rule: round coordinates to 3 decimal places (~110 meters accuracy)
 * so exact locations of found items are never exposed.
 */
export function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

const SYLHET_ZONE_COORDS: Record<string, { area: string; lat: number; lng: number }> = {
  syl_zinda: { area: "Zindabazar", lat: 24.895, lng: 91.869 },
  syl_bandar: { area: "Bandarbazar", lat: 24.891, lng: 91.868 },
  syl_upashahar: { area: "Upashahar", lat: 24.888, lng: 91.883 },
  syl_ambarkhana: { area: "Ambarkhana", lat: 24.904, lng: 91.869 },
  syl_subidbazar: { area: "Subid Bazar", lat: 24.905, lng: 91.858 },
  syl_rikabibazar: { area: "Rikabi Bazar", lat: 24.897, lng: 91.862 },
  syl_sust: { area: "SUST / Akhalia", lat: 24.918, lng: 91.832 },
  syl_mu: { area: "Bateshwar (MU)", lat: 24.922, lng: 91.933 },
  syl_tilagarh: { area: "Tilagarh", lat: 24.902, lng: 91.903 },
  syl_eidgah: { area: "Shahi Eidgah", lat: 24.908, lng: 91.882 },
  // Legacy campus zone keys mapped cleanly to Sylhet area centers
  lib_main: { area: "Central Library Area", lat: 24.901, lng: 91.871 },
  dining_hall: { area: "Zindabazar Food Court", lat: 24.896, lng: 91.871 },
  auditorium: { area: "Rikabi Bazar", lat: 24.897, lng: 91.861 },
  parking: { area: "Bandarbazar Parking", lat: 24.892, lng: 91.866 },
  sports_rec: { area: "Stadium Area", lat: 24.899, lng: 91.863 },
};

const TEXT_ZONE_MATCHES: Array<{ match: string; area: string; lat: number; lng: number }> = [
  { match: "amberkhana", area: "Ambarkhana", lat: 24.904, lng: 91.869 },
  { match: "ambarkhana", area: "Ambarkhana", lat: 24.904, lng: 91.869 },
  { match: "zindabazar", area: "Zindabazar", lat: 24.895, lng: 91.869 },
  { match: "upashahar", area: "Upashahar", lat: 24.888, lng: 91.883 },
  { match: "subid", area: "Subid Bazar", lat: 24.905, lng: 91.858 },
  { match: "rikabi", area: "Rikabi Bazar", lat: 24.897, lng: 91.862 },
  { match: "bandar", area: "Bandarbazar", lat: 24.891, lng: 91.868 },
  { match: "eidgah", area: "Shahi Eidgah", lat: 24.908, lng: 91.882 },
  { match: "shahjalal university", area: "SUST / Surma Gate", lat: 24.918, lng: 91.832 },
  { match: "sust", area: "SUST / Surma Gate", lat: 24.918, lng: 91.832 },
  { match: "metropolitan", area: "Bateshwar (MU)", lat: 24.922, lng: 91.933 },
  { match: "tilagarh", area: "Tilagarh", lat: 24.902, lng: 91.903 },
];

export function resolveRoundedZoneCoords(
  campusZone?: string | null
): { area: string; lat: number; lng: number } | null {
  if (!campusZone) return null;
  const trimmed = campusZone.trim();
  const direct = SYLHET_ZONE_COORDS[trimmed];
  if (direct) {
    return {
      area: direct.area,
      lat: roundCoord(direct.lat),
      lng: roundCoord(direct.lng),
    };
  }

  const lower = trimmed.toLowerCase();
  const found = TEXT_ZONE_MATCHES.find((entry) => lower.includes(entry.match));
  if (found) {
    return {
      area: found.area,
      lat: roundCoord(found.lat),
      lng: roundCoord(found.lng),
    };
  }

  return null;
}

/**
 * Deterministic tiny spread so pins in the same Sylhet zone don't stack directly
 * on top of one another, while staying rounded to 3 decimal places (~110 m).
 */
export function spreadCoordForZone(
  baseLat: number,
  baseLng: number,
  indexInZone: number
): { lat: number; lng: number } {
  if (indexInZone === 0) {
    return { lat: roundCoord(baseLat), lng: roundCoord(baseLng) };
  }
  const angle = indexInZone * 2.399963229728653; // Golden angle in radians
  const radius = 0.0012 * Math.ceil(indexInZone / 2);
  return {
    lat: roundCoord(baseLat + Math.sin(angle) * radius),
    lng: roundCoord(baseLng + Math.cos(angle) * radius),
  };
}
