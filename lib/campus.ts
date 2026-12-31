export const CAMPUS_REULEUT = { lat: 5.2341253, lng: 96.9881804 };
export const CAMPUS_BUKIT_INDAH = { lat: 5.2029363, lng: 97.0627026 };

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Straight-line distance to the nearest Unimal campus, or null when the listing has no coordinates. */
export function campusDistance(property: { lat: number; lng: number }): { campus: "Reuleut" | "Bukit Indah"; km: number } | null {
  if (!property.lat || !property.lng) return null;
  const reuleut = distanceKm(property, CAMPUS_REULEUT);
  const bukitIndah = distanceKm(property, CAMPUS_BUKIT_INDAH);
  return reuleut <= bukitIndah ? { campus: "Reuleut", km: reuleut } : { campus: "Bukit Indah", km: bukitIndah };
}

export function formatDistance(km: number): string {
  if (km < 1) return `±${Math.round(km * 1000)} m`;
  return `±${km.toFixed(1).replace(".", ",")} km`;
}
