"use client";

import { floorNumbers, statusLabel, unitAvailability, unitAvailabilityForRange, type UnitAvailability } from "@/lib/availability";
import type { Property, Unit } from "@/lib/types";
import { IconWarning } from "./icons";

export const STATUS_ORDER = ["available", "soon", "reserved", "occupied", "maintenance", "unknown"] as const;

const SHORT_LABEL: Record<UnitAvailability["status"], string> = {
  available: "Kosong",
  soon: "Segera kosong",
  reserved: "Dipesan",
  occupied: "Terisi",
  maintenance: "Perbaikan",
  unknown: "Belum dicek",
};

export interface UnitMapProps {
  property: Property;
  day: string;
  range?: { start: string; end: string };
  selectedUnitId?: string | null;
  onSelect?: (unitId: string) => void;
  variant?: "full" | "mini";
  /** Owner portal shows hidden units so they can be re-published; public views don't. */
  includeUnpublished?: boolean;
}

function floorTitle(property: Property, floor: number): string {
  if (property.type === "rumah") return "Unit rumah";
  return `Lantai ${floor}`;
}

function sortedUnits(units: Unit[]): Unit[] {
  return [...units].sort((a, b) => (b.floor !== a.floor ? b.floor - a.floor : a.number.localeCompare(b.number, "id", { numeric: true })));
}

export function UnitMap({ property, day, range, selectedUnitId, onSelect, variant = "full", includeUnpublished = false }: UnitMapProps) {
  const units = sortedUnits(includeUnpublished ? property.units : property.units.filter((u) => u.published));
  const mini = variant === "mini";

  if (units.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-line bg-paper px-4 py-6 text-sm text-muted">
        Belum ada unit yang dicatat untuk properti ini.
      </p>
    );
  }

  const availabilityFor = (unit: Unit): UnitAvailability =>
    range ? unitAvailabilityForRange(unit, property.occupancies, range.start, range.end) : unitAvailability(unit, property.occupancies, day);

  const floors = property.type === "rumah" ? [...new Set(units.map((u) => u.floor))].sort((a, b) => b - a) : floorNumbers(property);

  if (mini) {
    return (
      <div aria-hidden="true" className="rounded-md border border-line bg-paper p-2">
        {floors.map((floor) => (
          <div key={floor} className="mb-1.5 last:mb-0">
            <div className="mb-1 flex items-center gap-2">
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="grid grid-cols-6 gap-1">
              {units
                .filter((u) => u.floor === floor)
                .map((unit) => {
                  const av = availabilityFor(unit);
                  return (
                    <span key={unit.id} data-status={av.status} className="mini-unit-cell" title={`${unit.number}: ${av.label}`}>
                      {unit.number}
                    </span>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="rounded-t-[22px] rounded-b-md border border-line bg-surface p-3 sm:p-5" style={{ borderTopColor: "var(--color-brass-line)", borderTopWidth: 3 }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-semibold">{property.listingKind === "directory" ? "Kamar dan harga dari sumber publik" : "Tampak depan rumoh"}</p>
          <span className="text-xs text-muted">{units.length} {property.listingKind === "directory" ? "pilihan harga" : "unit tercatat"}</span>
        </div>
        <div className="space-y-4">
          {floors.map((floor) => {
            const floorUnits = units.filter((u) => u.floor === floor);
            const occupied = floorUnits.filter((u) => !["available", "soon", "unknown"].includes(availabilityFor(u).status)).length;
            return (
              <section key={floor} aria-label={floorTitle(property, floor)}>
                <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                  <h3 className="font-sans text-sm font-semibold">{floorTitle(property, floor)}</h3>
                  <span className="text-xs text-muted">
                    {floorUnits.length - occupied} dari {floorUnits.length} bisa ditempati
                  </span>
                </div>
                <div className={`grid gap-1.5 sm:gap-2 ${property.type === "rumah" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3 min-[420px]:grid-cols-4 sm:grid-cols-6"}`}>
                  {floorUnits.map((unit) => {
                    const av = availabilityFor(unit);
                    const selected = selectedUnitId === unit.id;
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        className={`unit-cell ${property.type === "rumah" ? "!min-h-20" : ""}`}
                        data-status={av.status}
                        aria-pressed={selected}
                        aria-label={`Kamar ${unit.number}, ${av.label}`}
                        onClick={() => onSelect?.(unit.id)}
                      >
                        <span className={`font-semibold leading-none ${property.type === "rumah" ? "text-xl" : "text-base"}`}>
                          {property.type === "rumah" ? unit.number : unit.number}
                        </span>
                        <span className={`leading-tight opacity-90 ${property.type === "rumah" ? "text-xs" : "text-[0.65rem]"}`}>
                          {property.type === "rumah" ? av.label : SHORT_LABEL[av.status]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
        <IconWarning size={14} />
        {property.listingKind === "directory"
          ? "Ketersediaan tiap kamar belum dikonfirmasi pemilik. Sel bertanda putus-putus berarti status belum dicek."
          : "Status dihitung dari catatan pemilik dan laporan pencari. Nama penghuni tidak pernah ditampilkan."}
      </p>
    </div>
  );
}

export function StatusLegend({ property, day, range }: { property?: Property | null; day: string; range?: { start: string; end: string } }) {
  if (!property) return null;
  const counts: Record<string, number> = {};
  for (const unit of property.units) {
    if (!unit.published) continue;
    const av = range
      ? unitAvailabilityForRange(unit, property.occupancies, range.start, range.end)
      : unitAvailability(unit, property.occupancies, day);
    counts[av.status] = (counts[av.status] ?? 0) + 1;
  }
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legenda status unit">
      {STATUS_ORDER.map((status) => (
        <li key={status} className="inline-flex items-center gap-1.5 text-xs text-muted">
          <span className="status-chip" data-status={status}>
            {statusLabel(status)}
          </span>
          <span className="font-semibold text-ink">{counts[status] ?? 0}</span>
        </li>
      ))}
    </ul>
  );
}
