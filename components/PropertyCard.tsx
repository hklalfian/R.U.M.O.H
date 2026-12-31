import Link from "next/link";
import { propertyCounts } from "@/lib/availability";
import { formatDate, formatRupiah } from "@/lib/date";
import { genderLabel } from "@/lib/gampong";
import { campusDistance, formatDistance } from "@/lib/campus";
import type { Property } from "@/lib/types";
import { CapGampongBadge, DirectoryDataBadge, FreshnessBadge, SyariahBadges, VerifiedSeal } from "./Badges";
import { IconPin } from "./icons";
import { UnitMap } from "./UnitMap";

const TYPE_LABEL: Record<Property["type"], string> = {
  kos: "Kos",
  rumah: "Rumah sewa",
  penginapan: "Penginapan",
};

export function PropertyCard({ property, today }: { property: Property; today: string }) {
  const counts = propertyCounts(property, today);
  const published = property.units.filter((u) => u.published);
  const priced = published.filter((u) => u.price > 0);
  const cheapest = priced.length > 0 ? priced.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const min = cheapest ? cheapest.price : null;
  const period = cheapest?.period ?? "month";
  const periodLabel = period === "month" ? "per bulan" : period === "year" ? "per tahun" : "per malam";
  const distance = campusDistance(property);

  return (
    <article className="group overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-ink">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:gap-5 sm:p-5">
        <div className="sm:w-56 sm:shrink-0">
          <UnitMap property={property} day={today} variant="mini" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-brass">
            {TYPE_LABEL[property.type]} &middot; {genderLabel(property.genderPolicy)}
          </p>
          <h3 className="mt-1 text-xl font-semibold leading-snug">
            <Link href={`/rumoh/${property.slug}`} className="no-underline text-ink hover:underline decoration-2 underline-offset-4">
              {property.name}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <IconPin size={15} />
            <span className="min-w-0">
              {property.gampong}, {property.city}
              {distance ? ` · ${formatDistance(distance.km)} ke Kampus Unimal ${distance.campus}` : ""}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <VerifiedSeal verified={property.ownerVerified} />
            <CapGampongBadge property={property} />
          </div>
          <div className="mt-2">
            <SyariahBadges flags={property.syariahFlags} />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              {min !== null ? (
                <p className="text-lg font-semibold">
                  {formatRupiah(min)} <span className="text-sm font-normal text-muted">{periodLabel}</span>
                </p>
              ) : (
                <p className="text-sm text-muted">Harga belum dicantumkan</p>
              )}
              <p className="mt-0.5 text-xs text-muted">
                <span className="font-semibold text-green">{counts.available} tersedia</span>
                {counts.soon > 0 ? `, ${counts.soon} segera kosong` : ""}
                {counts.reserved > 0 ? `, ${counts.reserved} dipesan` : ""}
                {counts.occupied > 0 ? `, ${counts.occupied} terisi` : ""}
                {counts.unknown > 0 ? `, ${counts.unknown} belum dikonfirmasi` : ""}
                {` dari ${counts.total} unit`}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1 sm:items-end">
              {property.listingKind === "directory" ? (
                <DirectoryDataBadge date={formatDate(property.confirmedAt)} />
              ) : (
                <FreshnessBadge confirmedAt={property.confirmedAt} today={today} />
              )}
              <Link href={`/rumoh/${property.slug}`} className="btn btn-outline btn-sm no-underline">
                Lihat peta kamar
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
