import { freshnessLabel } from "@/lib/date";
import type { Property } from "@/lib/types";
import { IconSeal, IconWarning } from "./icons";

export function FreshnessBadge({ confirmedAt, today }: { confirmedAt: string; today: string }) {
  const fresh = freshnessLabel(confirmedAt, today);
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
        fresh.stale ? "text-red" : "text-muted"
      }`}
    >
      {fresh.stale ? <IconWarning size={14} /> : <IconSeal size={14} />}
      {fresh.text}
      {fresh.stale ? " (perlu dikonfirmasi)" : ""}
    </span>
  );
}

/** Shown for directory listings: public research date, not an owner confirmation. */
export function DirectoryDataBadge({ date }: { date: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brass">
      <IconWarning size={14} /> Data publik {date}, belum dikonfirmasi pemilik
    </span>
  );
}

export function VerifiedSeal({ verified }: { verified: boolean }) {
  if (!verified) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
        <IconWarning size={14} /> Pemilik belum terverifikasi
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-green">
      <IconSeal size={14} /> Pemilik terverifikasi
    </span>
  );
}

export function CapGampongBadge({ property }: { property: Property }) {
  if (!property.capGampong) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brass">
      <IconSeal size={14} /> Cap Gampong {property.capGampong.gampong}
    </span>
  );
}

export function SyariahBadges({ flags }: { flags: string[] }) {
  if (flags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Penanda syariah dan aturan gender">
      {flags.map((flag) => (
        <li key={flag} className="rounded border border-green/30 bg-green-tint px-2 py-0.5 text-xs font-medium text-green">
          {flag}
        </li>
      ))}
    </ul>
  );
}

