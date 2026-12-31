import { addDays, diffDays } from "./date";
import type { Occupancy, Property, Unit, UnitStatus } from "./types";

export const SOON_DAYS = 7;

export interface UnitAvailability {
  status: UnitStatus;
  label: string;
  /** First day at or after the queried day with no active or pending occupancy. */
  nextAvailableOn: string;
  /** What blocks the unit today, never tenant identity. */
  heldBy?: "lease" | "booking" | "block" | "pending";
}

const STATUS_LABEL: Record<UnitStatus, string> = {
  available: "Tersedia",
  soon: "Segera kosong",
  reserved: "Dipesan",
  occupied: "Terisi",
  maintenance: "Perbaikan / nonaktif",
  unknown: "Belum dikonfirmasi",
};

export function statusLabel(status: UnitStatus): string {
  return STATUS_LABEL[status];
}

function isLive(occ: Occupancy): boolean {
  return occ.status === "active" || occ.status === "pending";
}

/** Half-open [start, end): the end date is free for the next tenant. */
function coversDay(occ: Occupancy, day: string): boolean {
  return occ.start <= day && day < occ.end;
}

function overlaps(occ: Pick<Occupancy, "start" | "end">, start: string, end: string): boolean {
  return occ.start < end && start < occ.end;
}

function nextFreeDay(unitOccupancies: Occupancy[], from: string): string {
  const live = unitOccupancies.filter(isLive);
  let cursor = from;
  for (let i = 0; i < 730; i += 1) {
    if (!live.some((o) => coversDay(o, cursor))) return cursor;
    cursor = addDays(cursor, 1);
  }
  return cursor;
}

/**
 * Derive the public status of a unit on a day from that unit's occupancies only.
 * Tenant fields never leave this module.
 */
export function unitAvailability(unit: Unit, occupancies: Occupancy[], day: string): UnitAvailability {
  const mine = occupancies.filter((o) => o.unitId === unit.id);
  const nextAvailableOn = nextFreeDay(mine, day);

  if (!unit.published) {
    return { status: "maintenance", label: "Nonaktif", nextAvailableOn };
  }

  const todays = mine.filter((o) => isLive(o) && coversDay(o, day));

  if (todays.length === 0) {
    if (unit.availabilityConfirmed === false) {
      return { status: "unknown", label: STATUS_LABEL.unknown, nextAvailableOn: day };
    }
    return { status: "available", label: STATUS_LABEL.available, nextAvailableOn };
  }

  if (todays.some((o) => o.kind === "block" && o.status === "active")) {
    return { status: "maintenance", label: STATUS_LABEL.maintenance, nextAvailableOn, heldBy: "block" };
  }

  if (todays.some((o) => o.status === "pending")) {
    return { status: "reserved", label: STATUS_LABEL.reserved, nextAvailableOn, heldBy: "pending" };
  }

  const lease = [...todays].sort((a, b) => (a.end < b.end ? -1 : 1))[0];
  if (lease.kind === "lease" && diffDays(lease.end, day) <= SOON_DAYS) {
    return {
      status: "soon",
      label: STATUS_LABEL.soon,
      nextAvailableOn,
      heldBy: "lease",
    };
  }
  return {
    status: "occupied",
    label: STATUS_LABEL.occupied,
    nextAvailableOn,
    heldBy: lease.kind === "booking" ? "booking" : "lease",
  };
}

/** The first live occupancy of the unit that collides with [start, end), if any. */
export function conflictingOccupancy(
  occupancies: Occupancy[],
  start: string,
  end: string,
  ignoreId?: string,
): Occupancy | undefined {
  return occupancies.find((o) => isLive(o) && o.id !== ignoreId && overlaps(o, start, end));
}

/**
 * Availability for a stay range [start, end). Penginapan guests pick check-in
 * and check-out dates rather than a single day.
 */
export function unitAvailabilityForRange(
  unit: Unit,
  occupancies: Occupancy[],
  start: string,
  end: string,
): UnitAvailability {
  const mine = occupancies.filter((o) => o.unitId === unit.id);
  const base = unitAvailability(unit, mine, start);
  if (!unit.published) return base;
  const clash = conflictingOccupancy(mine, start, end);
  if (!clash) return base;
  if (clash.kind === "block") {
    return { ...base, status: "maintenance", label: STATUS_LABEL.maintenance };
  }
  if (clash.status === "pending") {
    return { ...base, status: "reserved", label: STATUS_LABEL.reserved };
  }
  return { ...base, status: "occupied", label: "Terisi di tanggal itu" };
}

export interface StatusCounts {
  available: number;
  soon: number;
  reserved: number;
  occupied: number;
  maintenance: number;
  unknown: number;
  total: number;
}

export function propertyCounts(property: Property, day: string): StatusCounts {
  const counts: StatusCounts = {
    available: 0,
    soon: 0,
    reserved: 0,
    occupied: 0,
    maintenance: 0,
    unknown: 0,
    total: 0,
  };
  for (const unit of property.units) {
    if (!unit.published) continue;
    counts.total += 1;
    counts[unitAvailability(unit, property.occupancies, day).status] += 1;
  }
  return counts;
}

export function floorNumbers(property: Property): number[] {
  const floors = new Set<number>();
  for (const unit of property.units) floors.add(unit.floor);
  return [...floors].sort((a, b) => b - a);
}
