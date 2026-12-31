"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
import { todayISO } from "@/lib/date";
import { useStore } from "@/lib/store";
import type { Bathroom, PricePeriod, Property, Unit, UnitKind } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  property: Property;
  unit: Unit | null;
  mode: "edit" | "add";
}

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function UnitDialog({ open, onClose, property, unit, mode }: Props) {
  const { updateProperty } = useStore();
  const [number, setNumber] = useState("");
  const [floor, setFloor] = useState("1");
  const [kind, setKind] = useState<UnitKind>("room");
  const [capacity, setCapacity] = useState("1");
  const [size, setSize] = useState("");
  const [price, setPrice] = useState("");
  const [period, setPeriod] = useState<PricePeriod>("month");
  const [deposit, setDeposit] = useState("");
  const [bathroom, setBathroom] = useState<Bathroom>("dalam");
  const [facilities, setFacilities] = useState("");
  const [note, setNote] = useState("");
  const [published, setPublished] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDone(false);
    setErrors({});
    if (unit) {
      setNumber(unit.number);
      setFloor(String(unit.floor));
      setKind(unit.kind);
      setCapacity(String(unit.capacity));
      setSize(unit.sizeSqm ? String(unit.sizeSqm) : "");
      setPrice(String(unit.price));
      setPeriod(unit.period);
      setDeposit(unit.deposit ? String(unit.deposit) : "");
      setBathroom(unit.bathroom);
      setFacilities(unit.facilities.join(", "));
      setNote(unit.note ?? "");
      setPublished(unit.published);
    } else {
      const maxFloor = property.units.reduce((max, u) => Math.max(max, u.floor), 0) + 1;
      setNumber("");
      setFloor(String(property.units.length === 0 ? 1 : maxFloor));
      setKind(property.type === "rumah" ? "house" : "room");
      setCapacity(property.type === "rumah" ? "4" : "1");
      setSize("");
      setPrice(String(Math.round(property.units[0]?.price ?? 0) || 500_000));
      setPeriod(property.type === "penginapan" ? "night" : property.type === "rumah" ? "year" : "month");
      setDeposit("");
      setBathroom("dalam");
      setFacilities("WiFi, Kasur, Lemari");
      setNote("");
      setPublished(true);
    }
  }, [open, unit, property]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (number.trim().length === 0) next.number = "Nomor unit wajib diisi.";
    const floorNum = Number(floor);
    if (!Number.isInteger(floorNum) || floorNum < 1 || floorNum > 30) next.floor = "Lantai 1 sampai 30.";
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) next.price = "Harga harus lebih dari 0.";
    const capNum = Number(capacity);
    if (!Number.isInteger(capNum) || capNum < 1) next.capacity = "Kapasitas minimal 1 orang.";
    if (size !== "" && (Number.isNaN(Number(size)) || Number(size) <= 0)) next.size = "Ukuran harus berupa angka lebih dari 0.";
    const duplicate = property.units.some(
      (u) => u.id !== unit?.id && u.floor === floorNum && u.number.trim().toLowerCase() === number.trim().toLowerCase(),
    );
    if (duplicate) next.number = "Nomor itu sudah dipakai di lantai yang sama.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const record: Unit = {
      id: unit?.id ?? `${property.id}-${number.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
      propertyId: property.id,
      floor: floorNum,
      number: number.trim(),
      kind,
      capacity: capNum,
      sizeSqm: size === "" ? undefined : Number(size),
      price: priceNum,
      period,
      deposit: deposit === "" ? undefined : Number(deposit),
      bathroom,
      facilities: splitList(facilities),
      note: note.trim() || undefined,
      published,
    };

    updateProperty(property.id, (p) => ({
      ...p,
      units: unit ? p.units.map((u) => (u.id === unit.id ? record : u)) : [...p.units, record],
      confirmedAt: todayISO(),
    }));
    setDone(true);
  };

  return (
    <Dialog open={open} onClose={onClose} title={done ? "Unit tersimpan" : mode === "edit" ? `Ubah kamar ${unit?.number}` : "Tambah unit baru"} wide>
      {done ? (
        <div className="space-y-4">
          <p className="font-semibold text-green">Data unit sudah diperbarui dan peta unit publik ikut berubah.</p>
          <div className="flex justify-end">
            <button type="button" className="btn btn-green" onClick={onClose}>
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="u-number" className="mb-1 block text-sm font-semibold">
                Nomor unit
              </label>
              <input id="u-number" className="field" value={number} onChange={(e) => setNumber(e.target.value)} aria-invalid={Boolean(errors.number)} aria-describedby={errors.number ? "u-number-err" : undefined} placeholder="Contoh: 205 atau B" />
              {errors.number ? (
                <p id="u-number-err" className="mt-1 text-sm font-medium text-red">
                  {errors.number}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="u-floor" className="mb-1 block text-sm font-semibold">
                Lantai
              </label>
              <input id="u-floor" className="field" type="number" inputMode="numeric" min={1} value={floor} onChange={(e) => setFloor(e.target.value)} aria-invalid={Boolean(errors.floor)} aria-describedby={errors.floor ? "u-floor-err" : undefined} />
              {errors.floor ? (
                <p id="u-floor-err" className="mt-1 text-sm font-medium text-red">
                  {errors.floor}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="u-kind" className="mb-1 block text-sm font-semibold">
                Bentuk unit
              </label>
              <select id="u-kind" className="field" value={kind} onChange={(e) => setKind(e.target.value as UnitKind)}>
                <option value="room">Kamar</option>
                <option value="bed">Tempat tidur</option>
                <option value="house">Rumah utuh</option>
              </select>
            </div>

            <div>
              <label htmlFor="u-price" className="mb-1 block text-sm font-semibold">
                Harga (Rp)
              </label>
              <input id="u-price" className="field" type="number" inputMode="numeric" min={0} step={50_000} value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? "u-price-err" : undefined} />
              {errors.price ? (
                <p id="u-price-err" className="mt-1 text-sm font-medium text-red">
                  {errors.price}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="u-period" className="mb-1 block text-sm font-semibold">
                Satuan harga
              </label>
              <select id="u-period" className="field" value={period} onChange={(e) => setPeriod(e.target.value as PricePeriod)}>
                <option value="month">Per bulan</option>
                <option value="year">Per tahun</option>
                <option value="night">Per malam</option>
              </select>
            </div>
            <div>
              <label htmlFor="u-deposit" className="mb-1 block text-sm font-semibold">
                Deposit (Rp)
              </label>
              <input id="u-deposit" className="field" type="number" inputMode="numeric" min={0} step={50_000} value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="Opsional" />
            </div>

            <div>
              <label htmlFor="u-cap" className="mb-1 block text-sm font-semibold">
                Kapasitas (orang)
              </label>
              <input id="u-cap" className="field" type="number" inputMode="numeric" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} aria-invalid={Boolean(errors.capacity)} aria-describedby={errors.capacity ? "u-cap-err" : undefined} />
              {errors.capacity ? (
                <p id="u-cap-err" className="mt-1 text-sm font-medium text-red">
                  {errors.capacity}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="u-size" className="mb-1 block text-sm font-semibold">
                Luas (m&sup2;)
              </label>
              <input id="u-size" className="field" type="number" inputMode="decimal" min={0} value={size} onChange={(e) => setSize(e.target.value)} aria-invalid={Boolean(errors.size)} aria-describedby={errors.size ? "u-size-err" : undefined} placeholder="Opsional" />
              {errors.size ? (
                <p id="u-size-err" className="mt-1 text-sm font-medium text-red">
                  {errors.size}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="u-bath" className="mb-1 block text-sm font-semibold">
                Kamar mandi
              </label>
              <select id="u-bath" className="field" value={bathroom} onChange={(e) => setBathroom(e.target.value as Bathroom)}>
                <option value="dalam">Dalam kamar</option>
                <option value="luar">Luar kamar</option>
                <option value="bersama">Bersama</option>
                <option value="none">Tanpa kamar mandi</option>
                <option value="unknown">Belum dicantumkan</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="u-fac" className="mb-1 block text-sm font-semibold">
              Fasilitas kamar
            </label>
            <input id="u-fac" className="field" value={facilities} onChange={(e) => setFacilities(e.target.value)} placeholder="Pisahkan dengan koma" />
          </div>
          <div>
            <label htmlFor="u-note" className="mb-1 block text-sm font-semibold">
              Catatan publik kamar
            </label>
            <textarea id="u-note" className="field min-h-20" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: menghadap laut, dekat pintu masuk." />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Unit ini tampil di peta publik
          </label>
          <p className="text-xs text-muted">Unit yang disembunyikan berstatus nonaktif di portal dan tidak ikut dihitung di ringkasan publik.</p>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              {mode === "edit" ? "Simpan unit" : "Tambah unit"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
