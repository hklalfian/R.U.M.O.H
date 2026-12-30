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
  near: "semua" | "usk" | "uin" | "sabang";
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
  usk: { lat: 5.568, lng: 95.341, radiusKm: 3, label: "USK Darussalam" },
  uin: { lat: 5.575, lng: 95.346, radiusKm: 3, label: "UIN Ar-Raniry" },
  sabang: { lat: 5.887, lng: 95.258, radiusKm: 12, label: "Iboih, Sabang" },
};

export const LANDMARK_OPTIONS = [
  { value: "semua", label: "Semua lokasi" },
  { value: "usk", label: "Dekat USK Darussalam" },
  { value: "uin", label: "Dekat UIN Ar-Raniry" },
  { value: "sabang", label: "Iboih, Sabang" },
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
      if (!u.published) return min;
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
