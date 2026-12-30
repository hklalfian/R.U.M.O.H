"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
import { IconPlus } from "@/components/icons";
import { UnitMap } from "@/components/UnitMap";
import { OccupancyDialog } from "@/components/owner/OccupancyDialog";
import { PropertyDialog } from "@/components/owner/PropertyDialog";
import { UnitDialog } from "@/components/owner/UnitDialog";
import { propertyCounts } from "@/lib/availability";
import { formatDate, todayISO } from "@/lib/date";
import { useStore } from "@/lib/store";
import type { Property, Unit } from "@/lib/types";

export function OwnerDashboard() {
  const { state, hydrated, loadError, needsOwnerKey, setOwnerKey, updateProperty, removeProperty, resolveReport, resetDemo } = useStore();
  const [keyInput, setKeyInput] = useState("");
  const [keyError, setKeyError] = useState("");
  const today = todayISO();
  const [propDialog, setPropDialog] = useState<{ open: boolean; edit?: Property | null }>({ open: false });
  const [occDialog, setOccDialog] = useState<{ open: boolean; property: Property | null; unit: Unit | null }>({ open: false, property: null, unit: null });
  const [unitDialog, setUnitDialog] = useState<{ open: boolean; property: Property | null; unit: Unit | null; mode: "edit" | "add" }>({ open: false, property: null, unit: null, mode: "add" });
  const [confirmDelete, setConfirmDelete] = useState<Property | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const confirmAvailability = (property: Property) => {
    updateProperty(property.id, (p) => ({ ...p, confirmedAt: today }));
  };

  const copyBrochure = async (property: Property) => {
    const url = `${window.location.origin}/rumoh/${property.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(property.id);
      window.setTimeout(() => setCopied((c) => (c === property.id ? null : c)), 2500);
    } catch {
      setCopied("fail");
    }
  };

  const submitKey = (event: FormEvent) => {
    event.preventDefault();
    const key = keyInput.trim();
    if (key.length < 6) {
      setKeyError("Kunci pemilik minimal 6 karakter.");
      return;
    }
    setKeyError("");
    setOwnerKey(key);
  };

  if (needsOwnerKey) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Portal pemilik</h1>
          <p className="mt-2 text-base text-muted">
            Portal pemilik dilindungi kunci bersama. Masukkan kunci pemilik untuk melihat catatan penyewa, pesan masuk, dan laporan.
          </p>
        </header>
        <form onSubmit={submitKey} noValidate className="mt-6 max-w-md rounded-xl border border-line bg-surface p-5">
          <label htmlFor="owner-key" className="mb-1 block text-sm font-semibold">
            Kunci pemilik
          </label>
          <input
            id="owner-key"
            type="password"
            className="field"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            autoComplete="current-password"
            aria-invalid={Boolean(keyError)}
            aria-describedby={keyError ? "owner-key-err" : undefined}
          />
          {keyError ? (
            <p id="owner-key-err" className="mt-1 text-sm font-medium text-red">
              {keyError}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary mt-4">
            Buka portal pemilik
          </button>
          <p className="mt-3 text-xs text-muted">Kunci disimpan di peramban ini dan dikirim lewat header ke server.</p>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Portal pemilik</h1>
          <p className="mt-2 max-w-2xl text-base text-muted">
            Catat penyewa, blokir kamar, dan biarkan status publik dihitung dari catatan itu. Nama dan nomor penyewa tetap tertutup untuk publik.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setPropDialog({ open: true, edit: null })}>
          <IconPlus size={18} /> Tambah properti
        </button>
      </header>

      {!hydrated ? (
        <div className="mt-8 space-y-3" aria-label="Memuat data properti">
          <p className="text-sm text-muted">Memuat data pemilik dari database...</p>
          {[0, 1].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" className="mt-8 rounded-xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">Data pemilik tidak bisa dimuat.</h2>
          <p className="mt-1 text-sm text-muted">{loadError}</p>
        </div>
      ) : state.properties.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">Belum ada properti di portal ini.</h2>
          <p className="mt-1 text-sm text-muted">Tambahkan satu bangunan, generate kamar massal, lalu bagikan tautan brosur ketersediaannya.</p>
          <button type="button" className="btn btn-green mt-4" onClick={() => setPropDialog({ open: true, edit: null })}>
            Tambah properti pertama
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {state.properties.map((property) => {
            const counts = propertyCounts(property, today);
            const messages = state.inquiries.filter((i) => i.propertyId === property.id);
            const openReports = state.reports.filter((r) => r.propertyId === property.id && !r.resolved);
            return (
              <section key={property.id} aria-labelledby={`prop-${property.id}`} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 id={`prop-${property.id}`} className="text-2xl font-semibold leading-tight">
                      {property.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {property.gampong}, {property.city} &middot; {counts.available} kosong, {counts.soon} segera kosong, {counts.reserved} dipesan, {counts.occupied} terisi, {counts.maintenance} perbaikan
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setUnitDialog({ open: true, property, unit: null, mode: "add" })}
                    >
                      Tambah unit
                    </button>
                    <Link href={`/rumoh/${property.slug}`} className="btn btn-outline btn-sm no-underline">
                      Lihat halaman publik
                    </Link>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => confirmAvailability(property)}>
                      Konfirmasi data hari ini
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setPropDialog({ open: true, edit: property })}>
                      Ubah info
                    </button>
                    <button type="button" className="btn btn-outline btn-sm text-red" onClick={() => setConfirmDelete(property)}>
                      Hapus
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
                  <div className="min-w-0">
                    <UnitMap
                      property={property}
                      day={today}
                      includeUnpublished
                      onSelect={(unitId) => {
                        const unit = property.units.find((u) => u.id === unitId) ?? null;
                        if (unit) setOccDialog({ open: true, property, unit });
                      }}
                    />
                  </div>
                  <div className="min-w-0 space-y-4">
                    <div className="rounded-lg border border-line bg-paper p-3">
                      <h3 className="font-sans text-sm font-semibold">Bagikan brosur ketersediaan</h3>
                      <p className="mt-1 text-xs text-muted">
                        Tautan publik berisi peta kamar, siap dikirim ke WhatsApp atau Instagram.
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <code className="min-w-0 flex-1 break-all rounded border border-line bg-surface px-2 py-1.5 text-xs">
                          /rumoh/{property.slug}
                        </code>
                        <button type="button" className="btn btn-green btn-sm" onClick={() => copyBrochure(property)}>
                          {copied === property.id ? "Tersalin" : "Salin tautan"}
                        </button>
                      </div>
                      {copied === "fail" ? (
                        <p className="mt-1 text-xs text-red">Peramban menolak akses papan klip. Salin dari bilah alamat halaman publik.</p>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="font-sans text-sm font-semibold">Kamar dan catatan</h3>
                      <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-paper">
                        {[...property.units]
                          .sort((a, b) => (b.floor !== a.floor ? b.floor - a.floor : a.number.localeCompare(b.number, "id", { numeric: true })))
                          .map((unit) => {
                            const live = property.occupancies.filter(
                              (o) => o.unitId === unit.id && (o.status === "active" || o.status === "pending"),
                            );
                            const note = live[0];
                            return (
                              <li key={unit.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                                <div className="min-w-0">
                                  <p className="font-semibold">
                                    Kamar {unit.number} <span className="font-normal text-muted">&middot; {unit.published ? "tampil" : "nonaktif"}</span>
                                  </p>
                                  <p className="text-xs text-muted">
                                    {note
                                      ? `${note.kind === "block" ? "Blokir" : note.kind === "booking" ? "Pemesanan" : "Sewa"} ${note.status === "pending" ? "menunggu konfirmasi" : "aktif"}: ${note.tenantName ?? note.note ?? "-"} (${note.start} sampai ${note.end})`
                                      : "Tidak ada catatan aktif."}
                                  </p>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => setOccDialog({ open: true, property, unit })}
                                  >
                                    Catat
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => setUnitDialog({ open: true, property, unit, mode: "edit" })}
                                  >
                                    Ubah unit
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                      </ul>
                    </div>

                    {messages.length > 0 ? (
                      <div>
                        <h3 className="font-sans text-sm font-semibold">Pesan masuk ({messages.length})</h3>
                        <ul className="mt-2 space-y-2">
                          {messages.map((inq) => {
                            const unit = inq.unitId ? property.units.find((u) => u.id === inq.unitId) : null;
                            return (
                              <li key={inq.id} className="rounded-lg border border-line bg-paper p-3 text-sm">
                                <p className="font-semibold">
                                  {inq.name} &middot; {inq.phone}
                                </p>
                                <p className="text-xs text-muted">
                                  {inq.kind === "survei" ? "Minta jadwal survei" : "Tanya ketersediaan"}
                                  {unit ? ` kamar ${unit.number}` : ""} &middot; {formatDate(inq.createdAt)}
                                </p>
                                <p className="mt-1">{inq.message}</p>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}

                    {openReports.length > 0 ? (
                      <div>
                        <h3 className="font-sans text-sm font-semibold">Laporan data ({openReports.length})</h3>
                        <ul className="mt-2 space-y-2">
                          {openReports.map((rep) => (
                            <li key={rep.id} className="rounded-lg border border-line bg-paper p-3 text-sm">
                              <p className="font-semibold">{rep.reason}</p>
                              {rep.note ? <p className="mt-0.5">{rep.note}</p> : null}
                              <p className="mt-1 text-xs text-muted">{formatDate(rep.createdAt)}</p>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm mt-2"
                                onClick={() => resolveReport(rep.id)}
                              >
                                Tandai selesai
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-muted">Data tersimpan di database Neon lewat Vercel. Belum ada akun atau pembayaran.</p>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            if (window.confirm("Kembalikan semua data ke keadaan awal? Perubahan Anda akan hilang.")) resetDemo();
          }}
        >
          Kembalikan data awal
        </button>
      </div>

      <PropertyDialog
        open={propDialog.open}
        onClose={() => setPropDialog({ open: false })}
        existing={propDialog.edit ?? null}
      />
      {occDialog.property && occDialog.unit ? (
        <OccupancyDialog
          open={occDialog.open}
          onClose={() => setOccDialog({ open: false, property: null, unit: null })}
          property={occDialog.property}
          unit={occDialog.unit}
        />
      ) : null}
      {unitDialog.property ? (
        <UnitDialog
          open={unitDialog.open}
          onClose={() => setUnitDialog({ open: false, property: null, unit: null, mode: "edit" })}
          property={unitDialog.property}
          unit={unitDialog.unit}
          mode={unitDialog.mode}
        />
      ) : null}
      <Dialog open={Boolean(confirmDelete)} onClose={() => setConfirmDelete(null)} title="Hapus properti?">
        <p className="text-sm text-muted">
          {confirmDelete ? `"${confirmDelete.name}" beserta ${confirmDelete.units.length} unit dan catatannya akan dihapus dari database. Tindakan ini tidak bisa dibatalkan.` : ""}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={() => setConfirmDelete(null)}>
            Batal
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (confirmDelete) removeProperty(confirmDelete.id);
              setConfirmDelete(null);
            }}
          >
            Hapus properti
          </button>
        </div>
      </Dialog>
    </div>
  );
}

