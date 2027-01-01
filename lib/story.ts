import { CAMPUS_BUKIT_INDAH, CAMPUS_REULEUT } from "./campus";
import type { Property } from "./types";

export const STORY_RADIUS_KM = 2.5;

// Proyeksi datar lokal: cukup akurat untuk rentang ~12 km antar kampus.
const ORIGIN = { lat: 5.21853, lng: 97.02544 };
const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG = 111.32 * Math.cos((ORIGIN.lat * Math.PI) / 180);

export interface StoryPoint {
  slug: string;
  name: string;
  gampong: string;
  type: Property["type"];
  /** Kilometer timur dan utara dari titik tengah dua kampus. */
  x: number;
  y: number;
  side: "reuleut" | "bukitindah" | "lain";
}

export interface StoryData {
  total: number;
  units: number;
  gampong: number;
  located: number;
  unlocated: number;
  kos: number;
  penginapan: number;
  rumah: number;
  reuleutCount: number;
  bukitindahCount: number;
  priced: number;
  points: StoryPoint[];
  campus: {
    reuleut: { x: number; y: number };
    bukitindah: { x: number; y: number };
  };
  radiusKm: number;
}

export function projectPoint(lat: number, lng: number): { x: number; y: number } {
  return {
    x: (lng - ORIGIN.lng) * KM_PER_DEG_LNG,
    y: (lat - ORIGIN.lat) * KM_PER_DEG_LAT,
  };
}

function sideFor(x: number, y: number, reuleut: { x: number; y: number }, bukitindah: { x: number; y: number }): StoryPoint["side"] {
  const dr = Math.hypot(x - reuleut.x, y - reuleut.y);
  const db = Math.hypot(x - bukitindah.x, y - bukitindah.y);
  if (dr <= db && dr <= STORY_RADIUS_KM) return "reuleut";
  if (db < dr && db <= STORY_RADIUS_KM) return "bukitindah";
  return "lain";
}

export function buildStoryData(properties: Property[]): StoryData {
  const campus = {
    reuleut: projectPoint(CAMPUS_REULEUT.lat, CAMPUS_REULEUT.lng),
    bukitindah: projectPoint(CAMPUS_BUKIT_INDAH.lat, CAMPUS_BUKIT_INDAH.lng),
  };
  const points: StoryPoint[] = [];
  let units = 0;
  let priced = 0;
  let reuleutCount = 0;
  let bukitindahCount = 0;
  let kos = 0;
  let penginapan = 0;
  let rumah = 0;
  const gampong = new Set<string>();

  for (const property of properties) {
    units += property.units.filter((unit) => unit.published).length;
    if (property.units.some((unit) => unit.price > 0)) priced += 1;
    if (property.type === "kos") kos += 1;
    else if (property.type === "penginapan") penginapan += 1;
    else rumah += 1;
    if (property.gampong.trim()) gampong.add(property.gampong.trim());

    if (property.lat > 0 && property.lng > 0) {
      const { x, y } = projectPoint(property.lat, property.lng);
      const side = sideFor(x, y, campus.reuleut, campus.bukitindah);
      if (side === "reuleut") reuleutCount += 1;
      if (side === "bukitindah") bukitindahCount += 1;
      points.push({ slug: property.slug, name: property.name, gampong: property.gampong, type: property.type, x, y, side });
    }
  }

  return {
    total: properties.length,
    units,
    gampong: gampong.size,
    located: points.length,
    unlocated: properties.length - points.length,
    kos,
    penginapan,
    rumah,
    reuleutCount,
    bukitindahCount,
    priced,
    points,
    campus,
    radiusKm: STORY_RADIUS_KM,
  };
}
