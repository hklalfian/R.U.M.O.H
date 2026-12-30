"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
import { conflictingOccupancy } from "@/lib/availability";
import { addDays, isISODate, todayISO } from "@/lib/date";
import { newId, useStore } from "@/lib/store";
import type { OccKind, OccStatus, Occupancy, Property, Unit } from "@/lib/types";

const KIND_LABEL: Record<OccKind, string> = {
  lease: "Sewa (penyewa menginap)",
  booking: "Pemesanan (booking)",
  block: "Blokir perbaikan / nonaktif",
};

const STATUS_LABEL: Record<OccStatus, string> = {
  active: "Aktif",
  pending: "Menunggu konfirmasi",
  ended: "Selesai",
  cancelled: "Dibatalkan",
};

interface Props {
  open: boolean;
  onClose: () => void;
  property: Property;
  unit: Unit | null;
  existing?: Occupancy | null;
  defaultKind?: OccKind;
}

export function OccupancyDialog({ open, onClose, property, unit, existing = null, defaultKind = "lease" }: Props) {
  const { updateProperty } = useStore();
  const today = todayISO();
  const [kind, setKind] = useState<OccKind>(defaultKind);
  const [status, setStatus] = useState<OccStatus>("active");
  const [tenantName, setTenantName] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 30));
  const [amount, setAmount] = useState("");
  const [deposit, setDeposit] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSaved(false);
    setErrors({});
    if (existing) {
      setKind(existing.kind);
      setStatus(existing.status);
      setTenantName(existing.tenantName ?? "");
      setTenantPhone(existing.tenantPhone ?? "");
      setStart(existing.start);
      setEnd(existing.end);
      setAmount(existing.rentAmount ? String(existing.rentAmount) : "");
      setDeposit(existing.deposit ? String(existing.deposit) : "");
      setNote(existing.note ?? "");
    } else {
      setKind(defaultKind);
      setStatus("active");
      setTenantName("");
      setTenantPhone("");
      setStart(today);
      setEnd(addDays(today, defaultKind === "booking" ? 2 : defaultKind === "block" ? 3 : 30));
      setAmount(String(unit?.price ?? ""));
      setDeposit(unit?.deposit ? String(unit.deposit) : "");
      setNote("");
    }
  }, [open, existing, defaultKind, today, unit]);

  if (!unit) return null;

  const live = status === "active" || status === "pending";
  const needsTenant = kind !== "block" && live;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!isISODate(start)) next.start = "Tanggal mulai wajib diisi.";
    if (!isISODate(end)) next.end = "Tanggal selesai wajib diisi.";
    if (isISODate(start) && isISODate(end) && end <= start) next.end = "Tanggal selesai harus setelah tanggal mulai.";
    if (needsTenant && tenantName.trim().length < 2) next.tenantName = "Nama penyewa wajib diisi, minimal 2 huruf. Data ini tidak pernah tampil publik.";
    if (live && isISODate(start) && isISODate(end) && end > start) {
      const mine = property.occupancies.filter((o) => o.unitId === unit.id);
      const clash = conflictingOccupancy(mine, start, end, existing?.id);
      if (clash) {
        next.dates = `Bentrok dengan catatan ${KIND_LABEL[clash.kind].toLowerCase()} di kamar ${unit.number} (${STATUS_LABEL[clash.status]}, ${clash.start} sampai ${clash.end}). Ubah tanggal atau akhiri catatan itu dulu.`;
      }
    }
    if (amount !== "" && (Number.isNaN(Number(amount)) || Number(amount) < 0)) next.amount = "Nominal sewa harus berupa angka 0 atau lebih.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const record: Occupancy = {
      id: existing?.id ?? newId("occ"),
      unitId: unit.id,
      kind,
      start,
      end,
      status,
      tenantName: kind === "block" ? undefined : tenantName.trim() || undefined,
      tenantPhone: kind === "block" ? undefined : tenantPhone.trim() || undefined,
      rentAmount: amount === "" ? undefined : Number(amount),
      deposit: deposit === "" ? undefined : Number(deposit),
      note: note.trim() || undefined,
    };

    updateProperty(property.id, (p) => ({
      ...p,
      occupancies: existing
        ? p.occupancies.map((o) => (o.id === existing.id ? record : o))
        : [...p.occupancies, record],
      confirmedAt: today,
    }));
    setSaved(true);
  };

  const endNow = () => {
    if (!existing) return;
    updateProperty(property.id, (p) => ({
      ...p,
      occupancies: p.occupancies.map((o) =>
        o.id === existing.id ? { ...o, status: "ended", end: o.end <= today ? o.end : today } : o,
      ),
      confirmedAt: today,
    }));
    onClose();
  };

  const title = existing ? `Ubah catatan kamar ${unit.number}` : `Catat kamar ${unit.number}`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={saved ? "Catatan tersimpan" : title}
      wide
    >
      {saved ? (
        <div className="space-y-4">
          <p className="font-semibold text-green">Status publik kamar {unit.number} sudah dihitung ulang dari catatan ini.</p>
          <p className="text-sm text-muted">
            Data penyewa hanya tersimpan di portal pemilik dan peramban ini. Halaman publik hanya menampilkan status dan tanggal tersedia berikutnya.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={() => setSaved(false)}>
              Catat lagi untuk kamar ini
            </button>
            <button type="button" className="btn btn-green" onClick={onClose}>
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Jenis catatan</legend>
            <div className="flex flex-wrap gap-x-4">
              {(Object.keys(KIND_LABEL) as OccKind[]).map((k) => (
                <label key={k} className="inline-flex min-h-11 items-center gap-2 text-sm">
                  <input type="radio" name="occ-kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                  {KIND_LABEL[k]}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="occ-status" className="mb-1 block text-sm font-semibold">
              Status catatan
            </label>
            <select id="occ-status" className="field" value={status} onChange={(e) => setStatus(e.target.value as OccStatus)}>
              <option value="active">Aktif (menempati kamar)</option>
              <option value="pending">Menunggu konfirmasi (kamar dipesan)</option>
              <option value="ended">Selesai (tidak menempati)</option>
              <option value="cancelled">Dibatalkan (tidak menempati)</option>
            </select>
            <p className="mt-1 text-xs text-muted">Hanya catatan aktif dan menunggu konfirmasi yang dihitung sebagai kamar terisi atau dipesan.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="occ-start" className="mb-1 block text-sm font-semibold">
                Mulai
              </label>
              <input id="occ-start" type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} aria-invalid={Boolean(errors.start)} aria-describedby={errors.start ? "occ-start-err" : undefined} />
              {errors.start ? (
                <p id="occ-start-err" className="mt-1 text-sm font-medium text-red">
                  {errors.start}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="occ-end" className="mb-1 block text-sm font-semibold">
                Selesai (tanggal kamar bebas lagi)
              </label>
              <input id="occ-end" type="date" className="field" value={end} onChange={(e) => setEnd(e.target.value)} aria-invalid={Boolean(errors.end)} aria-describedby={errors.end ? "occ-end-err" : undefined} />
              {errors.end ? (
                <p id="occ-end-err" className="mt-1 text-sm font-medium text-red">
                  {errors.end}
                </p>
              ) : null}
            </div>
          </div>
          {errors.dates ? (
            <p role="alert" className="rounded-md border border-red-300 bg-surface px-3 py-2 text-sm font-medium text-red">
              {errors.dates}
            </p>
          ) : (
            <p className="text-xs text-muted">Seperti kontrak: tanggal selesai dihitung sebagai hari kamar sudah bebas untuk penghuni berikutnya.</p>
          )}

          {kind !== "block" ? (
            <div className="rounded-lg border border-line bg-paper p-3">
              <p className="text-xs font-semibold text-muted">Data penyewa, hanya untuk pemilik</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="occ-name" className="mb-1 block text-sm font-semibold">
                    Nama penyewa
                  </label>
                  <input
                    id="occ-name"
                    className="field"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    autoComplete="off"
                    aria-invalid={Boolean(errors.tenantName)}
                    aria-describedby={errors.tenantName ? "occ-name-err" : "occ-name-hint"}
                  />
                  {errors.tenantName ? (
                    <p id="occ-name-err" className="mt-1 text-sm font-medium text-red">
                      {errors.tenantName}
                    </p>
                  ) : (
                    <p id="occ-name-hint" className="mt-1 text-xs text-muted">
                      Tidak pernah ditampilkan di halaman publik.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="occ-phone" className="mb-1 block text-sm font-semibold">
                    Nomor telepon penyewa
                  </label>
                  <input
                    id="occ-phone"
                    className="field"
                    type="tel"
                    inputMode="tel"
                    value={tenantPhone}
                    onChange={(e) => setTenantPhone(e.target.value)}
                    autoComplete="off"
                    placeholder="Opsional"
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="occ-amount" className="mb-1 block text-sm font-semibold">
                Nominal sewa
              </label>
              <input
                id="occ-amount"
                className="field"
                type="number"
                inputMode="numeric"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? "occ-amount-err" : undefined}
              />
              {errors.amount ? (
                <p id="occ-amount-err" className="mt-1 text-sm font-medium text-red">
                  {errors.amount}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="occ-deposit" className="mb-1 block text-sm font-semibold">
                Deposit
              </label>
              <input id="occ-deposit" className="field" type="number" inputMode="numeric" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </div>
          </div>

          <div>
            <label htmlFor="occ-note" className="mb-1 block text-sm font-semibold">
              Catatan internal
            </label>
            <textarea id="occ-note" className="field min-h-20" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: perbaikan atap, menunggu pelunasan." />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {existing && (existing.status === "active" || existing.status === "pending") ? (
                <button type="button" className="btn btn-outline text-red" onClick={endNow}>
                  Akhiri catatan hari ini
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary">
                Simpan catatan
              </button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}
