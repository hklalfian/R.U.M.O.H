import { propertyCounts } from "./availability";
import type { GenderPolicy, Property, PropertyType } from "./types";

export interface SearchFilters {
  q: string;
  type: PropertyType | "semua";
  gender: GenderPolicy | "semua";
  syariahOnly: boolean;
  maxPrice: number | null;
  availableNow: boolean;
  facilities: string[];
  near: "semua" | "reuleut" | "bukitindah" | "kruenggeukueh";
}

export const EMPTY_FILTERS: SearchFilters = {
  q: "",
  type: "semua",
  gender: "semua",
  syariahOnly: false,
  maxPrice: null,
  availableNow: false,
  facilities: [],
  near: "semua",
};

const LANDMARKS: Record<Exclude<SearchFilters["near"], "semua">, { lat: number; lng: number; radiusKm: number; label: string }> = {
  reuleut: { lat: 5.2341253, lng: 96.9881804, radiusKm: 2.5, label: "Kampus Unimal Reuleut" },
  bukitindah: { lat: 5.2029363, lng: 97.0627026, radiusKm: 2.5, label: "Kampus Unimal Bukit Indah" },
  kruenggeukueh: { lat: 5.236, lng: 97.03, radiusKm: 4, label: "Krueng Geukueh" },
};

export const LANDMARK_OPTIONS = [
  { value: "semua", label: "Semua lokasi" },
  { value: "reuleut", label: "Dekat Kampus Unimal Reuleut" },
  { value: "bukitindah", label: "Dekat Kampus Unimal Bukit Indah" },
  { value: "kruenggeukueh", label: "Krueng Geukueh, Dewantara" },
] as const;

export const ALL_FACILITIES = [
  "WiFi",
  "Dapur bersama",
  "KM dalam",
  "KM bersama",
  "Parkir motor",
  "Parkir mobil",
  "Air panas",
  "AC",
  "Ruang tamu",
] as const;

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function propertyMatches(property: Property, filters: SearchFilters, today: string): boolean {
  if (filters.type !== "semua" && property.type !== filters.type) return false;
  if (filters.gender !== "semua" && property.genderPolicy !== filters.gender) return false;
  if (filters.syariahOnly && property.syariahFlags.length === 0) return false;

  const counts = propertyCounts(property, today);
  const openNow = counts.available + counts.soon;
  if (filters.availableNow && openNow === 0) return false;

  if (filters.maxPrice !== null) {
    const cheapest = property.units.reduce<number | null>((min, u) => {
      if (!u.published || u.price <= 0) return min;
      return min === null || u.price < min ? u.price : min;
    }, null);
    if (cheapest === null || cheapest > filters.maxPrice) return false;
  }

  if (filters.facilities.length > 0) {
    const own = property.facilities.map((f) => f.toLowerCase());
    const ok = filters.facilities.every((want) => {
      const w = want.toLowerCase();
      return own.some((f) => f === w || (w === "wifi" && f === "wifi"));
    });
    if (!ok) return false;
  }

  if (filters.near !== "semua") {
    const landmark = LANDMARKS[filters.near];
    if (property.lat === 0 && property.lng === 0) return false;
    if (distanceKm(property, landmark) > landmark.radiusKm) return false;
  }

  const q = filters.q.trim().toLowerCase();
  if (q.length > 0) {
    const haystack = [
      property.name,
      property.gampong,
      property.district,
      property.city,
      property.address,
      property.ownerName,
      property.description,
      ...property.facilities,
      ...(property.capGampong ? [property.capGampong.gampong] : []),
    ]
      .join(" ")
      .toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.every((t) => haystack.includes(t))) return false;
  }

  return true;
}

export function filterProperties(properties: Property[], filters: SearchFilters, today: string): Property[] {
  return properties.filter((p) => propertyMatches(p, filters, today));
}
