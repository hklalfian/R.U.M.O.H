export type PropertyType = "kos" | "rumah" | "penginapan";
export type GenderPolicy = "putra" | "putri" | "campur" | "keluarga";
export type UnitKind = "room" | "bed" | "house";
export type PricePeriod = "month" | "year" | "night";
export type UnitStatus = "available" | "soon" | "reserved" | "occupied" | "maintenance";
export type OccKind = "lease" | "booking" | "block";
export type OccStatus = "active" | "pending" | "ended" | "cancelled";
export type Bathroom = "dalam" | "luar" | "bersama" | "none";

export interface Occupancy {
  id: string;
  unitId: string;
  kind: OccKind;
  start: string;
  end: string;
  status: OccStatus;
  tenantName?: string;
  tenantPhone?: string;
  rentAmount?: number;
  deposit?: number;
  note?: string;
  createdAt?: string;
}

export interface Unit {
  id: string;
  propertyId: string;
  floor: number;
  number: string;
  kind: UnitKind;
  capacity: number;
  sizeSqm?: number;
  price: number;
  period: PricePeriod;
  deposit?: number;
  bathroom: Bathroom;
  facilities: string[];
  note?: string;
  published: boolean;
}

export interface CapGampong {
  keuchik: string;
  gampong: string;
  verifiedAt: string;
}

export interface Property {
  id: string;
  slug: string;
  name: string;
  type: PropertyType;
  ownerName: string;
  ownerPhone: string;
  ownerVerified: boolean;
  gampong: string;
  district: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  genderPolicy: GenderPolicy;
  syariahFlags: string[];
  facilities: string[];
  rules: string[];
  description: string;
  confirmedAt: string;
  capGampong?: CapGampong;
  seasonalNote?: string;
  units: Unit[];
  occupancies: Occupancy[];
}

export interface Inquiry {
  id: string;
  propertyId: string;
  unitId?: string;
  kind: "tanya" | "survei";
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}

export interface AvailabilityReport {
  id: string;
  propertyId: string;
  unitId?: string;
  reason: string;
  note: string;
  createdAt: string;
  resolved: boolean;
}

export interface OwnerProfile {
  name: string;
  phone: string;
  pin: string;
}
