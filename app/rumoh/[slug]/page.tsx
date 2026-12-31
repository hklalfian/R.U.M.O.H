"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CapGampongBadge, DirectoryDataBadge, FreshnessBadge, SyariahBadges, VerifiedSeal } from "@/components/Badges";
import { IconBed, IconCalendar, IconDoor, IconKey, IconMessage, IconPin, IconRuler, IconShield, IconShower, IconWarning } from "@/components/icons";
import { InquiryDialog, ReportDialog } from "@/components/PropertyActions";
import { StatusLegend, UnitMap } from "@/components/UnitMap";
import { propertyCounts, unitAvailability, unitAvailabilityForRange, type UnitAvailability } from "@/lib/availability";
import { addDays, formatDate, formatPrice, formatRupiah, todayISO } from "@/lib/date";
import { genderLabel, propertyTypeLabel } from "@/lib/gampong";
import { campusDistance, formatDistance } from "@/lib/campus";
import { useStore } from "@/lib/store";
import type { Property, Unit } from "@/lib/types";

const BATHROOM_LABEL: Record<Unit["bathroom"], string> = {
  dalam: "KM dalam",
  luar: "KM luar",
  bersama: "KM bersama",
  none: "Tanpa KM",
  unknown: "Belum dicantumkan",
};

const OCCUPANT_LABEL: Record<NonNullable<UnitAvailability["heldBy"]>, string> = {
  lease: "Sedang disewa",
  booking: "Ada pemesanan",
  block: "Sedang diperbaiki atau diblokir",
  pending: "Pemesanan menunggu konfirmasi",
};

const SYARIAH_NOTE =
  "Penanda syariah diisi pemilik dan diverifikasi admin dari fasilitas serta aturan yang tercantum. Ini bukan fatwa atau sertifikasi.";

export default function PropertyDetailPage() {
  const params = useParams<{ slug: string }>();
  const { state, hydrated, loadError } = useStore();
  const today = useMemo(() => todayISO(), []);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [checkIn, setCheckIn] = useState(addDays(today, 0));
  const [checkOut, setCheckOut] = useState(addDays(today, 2));
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [inquiryKind, setInquiryKind] = useState<"tanya" | "survei">("tanya");

  const property = state.properties.find((p) => p.slug === params.slug);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm text-muted">Memuat detail rumoh...</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div role="alert" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-xl font-semibold">Detail rumoh tidak bisa dimuat.</h1>
        <p className="mt-1 text-sm text-muted">{loadError}</p>
      </div>
    );
  }
  if (!property) notFound();

  return (
    <PropertyDetail
      property={property}
      today={today}
      selectedUnitId={selectedUnitId}
      setSelectedUnitId={setSelectedUnitId}
      checkIn={checkIn}
      setCheckIn={setCheckIn}
      checkOut={checkOut}
      setCheckOut={setCheckOut}
      openInquiry={(kind) => {
        setInquiryKind(kind);
        setInquiryOpen(true);
      }}
      openReport={() => setReportOpen(true)}
      inquiryOpen={inquiryOpen}
      closeInquiry={() => setInquiryOpen(false)}
      reportOpen={reportOpen}
      closeReport={() => setReportOpen(false)}
      inquiryKind={inquiryKind}
    />
  );
}

interface DetailProps {
  property: Property;
  today: string;
  selectedUnitId: string | null;
  setSelectedUnitId: (id: string | null) => void;
  checkIn: string;
  setCheckIn: (v: string) => void;
  checkOut: string;
  setCheckOut: (v: string) => void;
  openInquiry: (kind: "tanya" | "survei") => void;
  openReport: () => void;
  inquiryOpen: boolean;
  closeInquiry: () => void;
  reportOpen: boolean;
  closeReport: () => void;
  inquiryKind: "tanya" | "survei";
}

function PropertyDetail({
  property,
  today,
  selectedUnitId,
  setSelectedUnitId,
  checkIn,
  setCheckOut,
  checkOut,
  setCheckIn,
  openInquiry,
  openReport,
  inquiryOpen,
  closeInquiry,
  reportOpen,
  closeReport,
  inquiryKind,
}: DetailProps) {
  const isLodging = property.type === "penginapan";
  const dateInvalid = isLodging && (!checkIn || !checkOut || checkOut <= checkIn);
  const range = isLodging && !dateInvalid ? { start: checkIn, end: checkOut } : undefined;
  const counts = propertyCounts(property, today);
  const units = [...property.units].sort((a, b) => (b.floor !== a.floor ? b.floor - a.floor : a.number.localeCompare(b.number, "id", { numeric: true })));
  const selected = units.find((u) => u.id === selectedUnitId) ?? null;
  const selectedAv = selected
    ? range
      ? unitAvailabilityForRange(selected, property.occupancies, range.start, range.end)
      : unitAvailability(selected, property.occupancies, today)
    : null;
  const nights = range ? Math.max(1, Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000)) : 0;
  const waLink = (unit?: Unit | null) => {
    const intro = unit
      ? `Selamat pagi, saya melihat ${property.name} kamar ${unit.number} di R.U.M.O.H. Apakah masih tersedia?`
      : `Selamat pagi, saya melihat ${property.name} di R.U.M.O.H. Boleh tanya ketersediaan kamar?`;
    return `https://wa.me/${property.ownerPhone}?text=${encodeURIComponent(intro)}`;
  };
  const hasOwnerContact = property.ownerPhone.length > 0;
  const distance = campusDistance(property);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="text-muted link-underline hover:text-ink">
              Beranda
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/cari?type=${property.type}`} className="text-muted link-underline hover:text-ink">
              {propertyTypeLabel(property.type)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {property.name}
          </li>
        </ol>
      </nav>

      <header className="mt-4 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brass">
            {propertyTypeLabel(property.type)} &middot; {genderLabel(property.genderPolicy)} &middot; {property.gampong}, {property.city}
          </p>
          <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{property.name}</h1>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
            <IconPin size={16} />
            <span>
              {property.address}
              {distance ? ` · ${formatDistance(distance.km)} garis lurus ke Kampus Unimal ${distance.campus}` : ""}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <VerifiedSeal verified={property.ownerVerified} />
            <CapGampongBadge property={property} />
            {property.listingKind === "directory" ? (
              <DirectoryDataBadge date={formatDate(property.confirmedAt)} />
            ) : (
              <FreshnessBadge confirmedAt={property.confirmedAt} today={today} />
            )}
          </div>
          <div className="mt-3">
            <SyariahBadges flags={property.syariahFlags} />
          </div>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-muted">{property.description}</p>
          {property.listingKind === "directory" ? (
            <div className="mt-4 max-w-prose rounded-lg border border-brass-line bg-surface p-3 text-sm">
              <p className="font-semibold text-brass">Data direktori dari sumber publik</p>
              <p className="mt-1 text-muted">
                {property.dataNote ??
                  "Nama, alamat, dan kontak dicatat dari sumber publik. Pemilik belum mengonfirmasi ketersediaan kamar atau harga terbaru."}
              </p>
              {property.sourceUrls && property.sourceUrls.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs">
                  {property.sourceUrls.map((url) => (
                    <li key={url} className="min-w-0 break-all">
                      <a href={url} target="_blank" rel="noopener noreferrer" className="text-green link-underline">
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside aria-label="Ringkasan properti" className="min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-sans text-sm font-semibold text-muted">Ringkasan hari ini</h2>
          <p className="mt-1 text-2xl font-semibold">
            {property.listingKind === "directory" ? (
              <span className="text-base font-normal text-muted">Ketersediaan kamar belum dikonfirmasi pemilik</span>
            ) : (
              <>
                {counts.available} <span className="text-base font-normal text-muted">dari {counts.total} unit terkonfirmasi tersedia</span>
              </>
            )}
          </p>
          <div className="mt-3">
            <StatusLegend property={property} day={today} range={range} />
          </div>
          <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Pemilik / pengelola</dt>
              <dd className="text-right font-medium">{property.ownerName || "Belum tercantum di sumber publik"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{property.listingKind === "directory" ? "Tanggal data publik" : "Tanggal konfirmasi terakhir"}</dt>
              <dd className="text-right font-medium">{formatDate(property.confirmedAt)}</dd>
            </div>
            {property.capGampong ? (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Cap Gampong</dt>
                <dd className="text-right font-medium">
                  {property.capGampong.keuchik}, {formatDate(property.capGampong.verifiedAt)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Data</dt>
              <dd className="text-right font-medium">{property.listingKind === "directory" ? "Sumber publik, belum dikonfirmasi pemilik" : "Database Neon"}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" className="btn btn-primary w-full" onClick={() => openInquiry("tanya")}>
              <IconMessage size={18} /> Tanya ketersediaan
            </button>
            {hasOwnerContact ? (
              <a href={waLink(selected)} target="_blank" rel="noopener noreferrer" className="btn btn-green w-full no-underline">
                Chat pemilik di WhatsApp
              </a>
            ) : (
              <p className="rounded-lg border border-line bg-paper p-3 text-xs text-muted">
                Nomor WhatsApp pemilik belum tercantum. Kirim pertanyaan lewat formulir, nanti pemilik melihatnya di portal.
              </p>
            )}
            <button type="button" className="btn btn-ghost w-full text-sm" onClick={openReport}>
              <IconWarning size={16} /> Laporkan data tidak akurat
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            {hasOwnerContact
              ? "Tautan WhatsApp membuka aplikasi Anda dengan pesan yang sudah diisi. R.U.M.O.H tidak mengirim pesan sendiri."
              : "R.U.M.O.H tidak mengirim pesan keluar. Pertanyaan dari formulir tersimpan di portal pemilik."}
          </p>
        </aside>
      </header>

      <section aria-labelledby="peta-judul" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="peta-judul" className="text-2xl font-semibold sm:text-3xl">
              Peta unit {property.name}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Pilih kamar untuk melihat harga, ukuran, dan fasilitasnya. Status dihitung dari catatan pemilik per unit.
            </p>
          </div>
          {selected ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedUnitId(null)}>
              Tutup pilihan kamar
            </button>
          ) : null}
        </div>

        {isLodging ? (
          <div className="mt-4 rounded-xl border border-line bg-surface p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div>
                <label htmlFor="checkin" className="mb-1 block text-sm font-semibold">
                  Check-in
                </label>
                <input
                  id="checkin"
                  type="date"
                  className="field"
                  value={checkIn}
                  min={today}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1));
                  }}
                />
              </div>
              <div>
                <label htmlFor="checkout" className="mb-1 block text-sm font-semibold">
                  Check-out
                </label>
                <input
                  id="checkout"
                  type="date"
                  className="field"
                  value={checkOut}
                  min={addDays(checkIn, 1)}
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              </div>
              <p className="text-sm text-muted sm:pb-3">
                {dateInvalid ? "Tanggal check-out harus setelah check-in." : `${nights} malam dipilih`}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-4 inline-flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm text-muted">
            <IconCalendar size={16} /> Status dihitung per {formatDate(today)}.
          </p>
        )}

        <div className="mt-4 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <div className="min-w-0">
            {dateInvalid ? (
              <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Perbaiki tanggal menginap untuk melihat ketersediaan kamar.</p>
            ) : (
              <UnitMap
                property={property}
                day={today}
                range={range}
                selectedUnitId={selectedUnitId}
                onSelect={(id) => setSelectedUnitId(id === selectedUnitId ? null : id)}
              />
            )}
          </div>

          <div className="min-w-0">
            {selected && selectedAv ? (
              <article className="rounded-xl border border-ink bg-surface p-4 sm:p-5" aria-live="polite">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-brass">
                      {property.type === "rumah" ? "Unit rumah" : "Kamar"} {selected.number} &middot; Lantai {selected.floor}
                    </p>
                    <h3 className="mt-0.5 text-2xl font-semibold">
                      {property.type === "rumah" ? `Rumah ${selected.number}` : `Kamar ${selected.number}`}
                    </h3>
                  </div>
                  <span className="status-chip" data-status={selectedAv.status}>
                    {selectedAv.label}
                  </span>
                </div>

                <p className="mt-3 text-2xl font-semibold">
                  {formatPrice(selected.price, selected.period)}
                </p>
                {selected.deposit ? <p className="mt-0.5 text-sm text-muted">Deposit {formatRupiah(selected.deposit)}</p> : null}

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
                  <div>
                    <dt className="flex items-center gap-1.5 text-muted"><IconBed size={15} /> Kapasitas</dt>
                    <dd className="mt-0.5 font-medium">{selected.capacity} orang</dd>
                  </div>
                  {selected.sizeSqm ? (
                    <div>
                      <dt className="flex items-center gap-1.5 text-muted"><IconRuler size={15} /> Ukuran</dt>
                      <dd className="mt-0.5 font-medium">{selected.sizeSqm} m&sup2;</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="flex items-center gap-1.5 text-muted"><IconShower size={15} /> Kamar mandi</dt>
                    <dd className="mt-0.5 font-medium">{BATHROOM_LABEL[selected.bathroom]}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 text-muted"><IconKey size={15} /> Tersedia mulai</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedAv.status === "available" ? "Sekarang" : formatDate(selectedAv.nextAvailableOn)}
                    </dd>
                  </div>
                </dl>

                {selectedAv.heldBy ? (
                  <p className="mt-3 text-sm text-muted">
                    {OCCUPANT_LABEL[selectedAv.heldBy]}
                    {selectedAv.status === "soon" ? `, berakhir ${formatDate(selectedAv.nextAvailableOn)}` : ""}. Identitas penghuni tidak ditampilkan.
                  </p>
                ) : null}
                {selected.note ? <p className="mt-2 text-sm text-muted">{selected.note}</p> : null}

                <div className="mt-4 border-t border-line pt-4">
                  <h4 className="text-sm font-semibold">Fasilitas kamar</h4>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {selected.facilities.map((f) => (
                      <li key={f} className="rounded border border-line bg-paper px-2 py-0.5 text-xs">
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  {selectedAv.status === "available" || selectedAv.status === "soon" ? (
                    <button type="button" className="btn btn-primary flex-1" onClick={() => openInquiry("tanya")}>
                      Tanya kamar {selected.number}
                    </button>
                  ) : null}
                  {hasOwnerContact ? (
                    <a href={waLink(selected)} target="_blank" rel="noopener noreferrer" className="btn btn-green flex-1 no-underline">
                      WhatsApp pemilik
                    </a>
                  ) : null}
                </div>
              </article>
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-surface p-5">
                <h3 className="text-lg font-semibold">Pilih salah satu kamar di peta</h3>
                <p className="mt-1 text-sm text-muted">
                  Detail kamar akan muncul di sini: harga, ukuran, kamar mandi, fasilitas, dan tanggal tersedia berikutnya.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="unit-judul" className="mt-10">
        <h2 id="unit-judul" className="text-2xl font-semibold">
          Daftar unit dan harganya
        </h2>
        <p className="mt-1 text-sm text-muted">Tabel yang sama dengan peta di atas, untuk dibaca berurutan.</p>

        <div className="mt-4 hidden overflow-x-auto rounded-xl border border-line bg-surface md:block">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Daftar unit {property.name} beserta status dan harga</caption>
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="px-4 py-3 font-semibold">Unit</th>
                <th scope="col" className="px-4 py-3 font-semibold">Lantai</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tersedia mulai</th>
                <th scope="col" className="px-4 py-3 font-semibold">Harga</th>
                <th scope="col" className="px-4 py-3 font-semibold">Detail</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => {
                const av = range ? unitAvailabilityForRange(unit, property.occupancies, range.start, range.end) : unitAvailability(unit, property.occupancies, today);
                return (
                  <tr key={unit.id} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-3 text-left font-semibold">{unit.number}</th>
                    <td className="px-4 py-3">{unit.floor}</td>
                    <td className="px-4 py-3">
                      <span className="status-chip" data-status={av.status}>
                        {av.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">{av.status === "available" ? "Sekarang" : formatDate(av.nextAvailableOn)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatPrice(unit.price, unit.period)}
                    </td>
                    <td className="px-4 py-3">
                      <button type="button" className="text-sm font-semibold text-green link-underline" onClick={() => setSelectedUnitId(unit.id)}>
                        Lihat kamar {unit.number}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ul className="mt-4 space-y-2 md:hidden">
          {units.map((unit) => {
            const av = range ? unitAvailabilityForRange(unit, property.occupancies, range.start, range.end) : unitAvailability(unit, property.occupancies, today);
            return (
              <li key={unit.id} className="rounded-xl border border-line bg-surface p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">Kamar {unit.number}</p>
                  <span className="status-chip" data-status={av.status}>
                    {av.label}
                  </span>
                </div>
                <p className="mt-1 text-sm tabular-nums">
                  {formatPrice(unit.price, unit.period)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Lantai {unit.floor} &middot; {BATHROOM_LABEL[unit.bathroom]} &middot;{" "}
                  {av.status === "available" ? "tersedia sekarang" : `tersedia mulai ${formatDate(av.nextAvailableOn)}`}
                </p>
                <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => setSelectedUnitId(unit.id)}>
                  Lihat detail kamar {unit.number}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="fasilitas-judul" className="mt-10 grid gap-6 md:grid-cols-2">
        <div>
          <h2 id="fasilitas-judul" className="text-2xl font-semibold">
            Fasilitas bangunan
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {property.facilities.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <span className="text-green"><IconDoor size={16} /></span> {f}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-2xl font-semibold">Aturan dan catatan</h2>
          <ul className="mt-3 space-y-2">
            {property.rules.map((r) => (
              <li key={r} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
                {r}
              </li>
            ))}
          </ul>
          {property.seasonalNote ? (
            <p className="mt-4 rounded-lg border border-brass-line bg-surface p-3 text-sm">
              <strong>Catatan musim:</strong> {property.seasonalNote}
            </p>
          ) : null}
          {property.syariahFlags.length > 0 ? (
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <IconShield size={15} />
              {SYARIAH_NOTE}
            </p>
          ) : null}
          {property.type === "kos" ? (
            <p className="mt-2 text-xs text-muted">
              Harga per kamar. Deposit dikembalikan saat penghuni keluar, sesuai aturan pemilik.
            </p>
          ) : null}
        </div>
      </section>

      <InquiryDialog
        open={inquiryOpen}
        onClose={closeInquiry}
        propertyId={property.id}
        propertyName={property.name}
        unitNumber={selected?.number}
        initialKind={inquiryKind}
      />
      <ReportDialog
        open={reportOpen}
        onClose={closeReport}
        propertyId={property.id}
        propertyName={property.name}
        unitNumber={selected?.number}
      />
    </div>
  );
}
