import { propertyCounts } from "./availability";
import { formatPeriod, formatRupiah } from "./date";
import { slugify } from "./slug";
import type { Property, PropertyType } from "./types";

export interface GampongSummary {
  slug: string;
  name: string;
  district: string;
  city: string;
  properties: Property[];
  keuchik?: string;
  totalUnits: number;
  availableUnits: number;
  cappedCount: number;
}

export function gampongSlug(name: string): string {
  return slugify(name);
}

export function buildGampongSummaries(properties: Property[], day: string): GampongSummary[] {
  const map = new Map<string, GampongSummary>();
  for (const property of properties) {
    const name = property.gampong.trim();
    if (!name) continue;
    const slug = gampongSlug(name);
    let summary = map.get(slug);
    if (!summary) {
      summary = {
        slug,
        name,
        district: property.district,
        city: property.city,
        properties: [],
        keuchik: property.capGampong?.keuchik,
        totalUnits: 0,
        availableUnits: 0,
        cappedCount: 0,
      };
      map.set(slug, summary);
    }
    summary.properties.push(property);
    const counts = propertyCounts(property, day);
    summary.totalUnits += counts.total;
    summary.availableUnits += counts.available;
    if (property.capGampong) {
      summary.cappedCount += 1;
      summary.keuchik = property.capGampong.keuchik;
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export function propertyPriceLine(property: Property): string {
  const priced = property.units.filter((u) => u.published && u.price > 0);
  if (priced.length === 0) return "Harga belum dicantumkan";
  const min = Math.min(...priced.map((u) => u.price));
  return `${formatRupiah(min)} ${formatPeriod(priced[0].period)}`;
}

export function propertyTypeLabel(type: PropertyType): string {
  return type === "kos" ? "Kos" : type === "rumah" ? "Rumah sewa" : "Penginapan";
}

export function genderLabel(gender: Property["genderPolicy"]): string {
  if (gender === "unknown") return "Jenis penghuni belum dipastikan";
  return gender === "putra" ? "Putra" : gender === "putri" ? "Putri" : gender === "keluarga" ? "Keluarga" : "Campur";
}

