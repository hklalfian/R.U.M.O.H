"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
import { todayISO } from "@/lib/date";
import { newId, useStore } from "@/lib/store";
import { slugify, uniqueSlug } from "@/lib/slug";
import type { GenderPolicy, PricePeriod, Property, PropertyType, Unit } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  existing?: Property | null;
}

const TYPE_LABEL: Record<PropertyType, string> = {
  kos: "Kos / asrama",
  rumah: "Rumah sewa / kontrakan",
  penginapan: "Penginapan sementara",
};

function splitList(raw: string): string[] {
  return raw
    .split(/[,\n]/)
    .map((s) => s.replace(/\b\w/g, (c) => c.toUpperCase()).trim())
    .filter(Boolean)
    .filter((v, i, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i);
}

function splitLines(raw: string): string[] {
  return raw
    .split("\n")
    .map((s) => s.trim())
    .filter((v, i, arr) => v.length > 0 && arr.indexOf(v) === i);
}

export function PropertyDialog({ open, onClose, existing = null }: Props) {
  const { state, addProperty, updateProperty } = useStore();

  const [name, setName] = useState("");
  const [type, setType] = useState<PropertyType>("kos");
  const [gender, setGender] = useState<GenderPolicy>("putri");
  const [gampong, setGampong] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("Banda Aceh");
  const [address, setAddress] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [description, setDescription] = useState("");
  const [facilities, setFacilities] = useState("");
  const [rules, setRules] = useState("");
  const [syariahFlags, setSyariahFlags] = useState("");
  const [floors, setFloors] = useState("2");
  const [perFloor, setPerFloor] = useState("4");
  const [basePrice, setBasePrice] = useState("750000");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSaved(false);
    setErrors({});
    if (existing) {
      setName(existing.name);
      setType(existing.type);
      setGender(existing.genderPolicy);
      setGampong(existing.gampong);
      setDistrict(existing.district);
      setCity(existing.city);
      setAddress(existing.address);
      setOwnerName(existing.ownerName);
      setOwnerPhone(existing.ownerPhone);
      setDescription(existing.description);
      setFacilities(existing.facilities.join(", "));
      setRules(existing.rules.join("\n"));
      setSyariahFlags(existing.syariahFlags.join(", "));
    } else {
      setName("");
      setType("kos");
      setGender("putri");
      setGampong("");
      setDistrict("");
      setCity("Banda Aceh");
      setAddress("");
      setOwnerName("");
      setOwnerPhone("");
      setDescription("");
      setFacilities("WiFi, Kasur, Lemari, KM dalam");
      setRules("Jam tenang 22.00\nTamu hanya sampai ruang tamu");
      setSyariahFlags("");
      setFloors("2");
      setPerFloor("4");
      setBasePrice("750000");
    }
  }, [open, existing]);

  const isEdit = Boolean(existing);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 3) next.name = "Nama rumoh minimal 3 huruf.";
    if (gampong.trim().length < 2) next.gampong = "Nama gampong wajib diisi.";
    if (city.trim().length < 2) next.city = "Kota atau kabupaten wajib diisi.";
    if (ownerName.trim().length < 2) next.ownerName = "Nama pemilik wajib diisi agar tampil di halaman publik.";
    const phone = ownerPhone.replace(/[\s\-().]/g, "");
    if (!/^(\+?62|0)8\d{7,12}$/.test(phone)) next.ownerPhone = "Nomor WhatsApp pemilik diawali 08 atau +628.";

    let floorCount = 1;
    let countPerFloor = 1;
    let price = 0;
    if (!isEdit) {
      floorCount = Number(floors);
      countPerFloor = Number(perFloor);
      price = Number(basePrice);
      if (!Number.isInteger(floorCount) || floorCount < 1 || floorCount > 10) next.floors = "Jumlah lantai 1 sampai 10.";
      if (!Number.isInteger(countPerFloor) || countPerFloor < 1 || countPerFloor > 20) next.perFloor = "Jumlah unit per lantai 1 sampai 20.";
      if (!Number.isFinite(price) || price <= 0) next.basePrice = "Harga dasar harus lebih dari 0.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const meta = {
      name: name.trim(),
      type,
      genderPolicy: gender,
      gampong: gampong.trim(),
      district: district.trim() || gampong.trim(),
      city: city.trim(),
      address: address.trim() || gampong.trim(),
      ownerName: ownerName.trim(),
      ownerPhone: phone,
      description:
        description.trim() ||
        `${TYPE_LABEL[type]} di ${gampong.trim()}, ${city.trim()}. Dikelola oleh ${ownerName.trim()}.`,
      facilities: splitList(facilities),
      rules: splitLines(rules),
      syariahFlags: splitList(syariahFlags),
      confirmedAt: todayISO(),
    };

    if (existing) {
      updateProperty(existing.id, (p) => ({ ...p, ...meta }));
      setSaved(true);
      return;
    }

    const id = newId("prop");
    const taken = new Set(state.properties.map((p) => p.slug));
    const slug = uniqueSlug(slugify(name), taken);
    const period: PricePeriod = type === "penginapan" ? "night" : type === "rumah" ? "year" : "month";
    const units: Unit[] = [];

    if (type === "rumah") {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      for (let i = 0; i < floorCount * countPerFloor && i < 26; i += 1) {
        units.push({
          id: `${id}-${letters[i]}`,
          propertyId: id,
          floor: 1,
          number: letters[i],
          kind: "house",
          capacity: 4,
          sizeSqm: 45,
          price: price + i * 1_500_000,
          period,
          deposit: Math.round(price * 0.15),
          bathroom: "dalam",
          facilities: splitList(facilities),
          published: true,
        });
      }
    } else {
      for (let f = 1; f <= floorCount; f += 1) {
        for (let i = 1; i <= countPerFloor; i += 1) {
          const number = `${f}${String(i).padStart(2, "0")}`;
          units.push({
            id: `${id}-${number}`,
            propertyId: id,
            floor: f,
            number,
            kind: type === "penginapan" ? "room" : "room",
            capacity: type === "penginapan" ? 2 : 1,
            sizeSqm: type === "penginapan" ? 16 : 9,
            price: price + (f - 1) * 50_000 + (i - 1) * 25_000,
            period,
            deposit: type === "penginapan" ? 0 : price,
            bathroom: "dalam",
            facilities: splitList(facilities),
            published: true,
          });
        }
      }
    }

    addProperty({
      id,
      slug,
      lat: 5.55,
      lng: 95.32,
      ownerVerified: false,
      units,
      occupancies: [],
      ...meta,
    });
    setSaved(true);
  };

  const title = isEdit ? `Ubah info ${existing?.name ?? ""}` : saved ? "Properti tersimpan" : "Tambah properti baru";

  return (
    <Dialog open={open} onClose={onClose} title={title} wide>
      {saved && !isEdit ? (
        <div className="space-y-4">
          <p className="font-semibold text-green">Properti baru sudah masuk ke daftar portal dan langsung tampil di pencarian publik.</p>
          <p className="text-sm text-muted">
            Status semua unit baru dihitung kosong. Mulai catat penyewa atau blokir kamar dari peta unit agar status publiknya hidup.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={() => setSaved(false)}>
              Tambah properti lain
            </button>
            <button type="button" className="btn btn-green" onClick={onClose}>
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="p-name" className="mb-1 block text-sm font-semibold">
                Nama rumoh
              </label>
              <input id="p-name" className="field" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "p-name-err" : undefined} placeholder="Contoh: Kos Putri Lamteh" />
              {errors.name ? (
                <p id="p-name-err" className="mt-1 text-sm font-medium text-red">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="p-type" className="mb-1 block text-sm font-semibold">
                Jenis
              </label>
              <select id="p-type" className="field" value={type} onChange={(e) => setType(e.target.value as PropertyType)} disabled={isEdit}>
                {(Object.keys(TYPE_LABEL) as PropertyType[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="p-gender" className="mb-1 block text-sm font-semibold">
                Peruntukan
              </label>
              <select id="p-gender" className="field" value={gender} onChange={(e) => setGender(e.target.value as GenderPolicy)}>
                <option value="putri">Putri</option>
                <option value="putra">Putra</option>
                <option value="campur">Campur</option>
                <option value="keluarga">Keluarga</option>
                <option value="unknown">Belum dipastikan</option>
              </select>
            </div>

            <div>
              <label htmlFor="p-gampong" className="mb-1 block text-sm font-semibold">
                Gampong
              </label>
              <input id="p-gampong" className="field" value={gampong} onChange={(e) => setGampong(e.target.value)} aria-invalid={Boolean(errors.gampong)} aria-describedby={errors.gampong ? "p-gampong-err" : undefined} placeholder="Nama gampong" />
              {errors.gampong ? (
                <p id="p-gampong-err" className="mt-1 text-sm font-medium text-red">
                  {errors.gampong}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="p-district" className="mb-1 block text-sm font-semibold">
                Kecamatan
              </label>
              <input id="p-district" className="field" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Opsional, default sama dengan gampong" />
            </div>
            <div>
              <label htmlFor="p-city" className="mb-1 block text-sm font-semibold">
                Kota / kabupaten
              </label>
              <input id="p-city" className="field" value={city} onChange={(e) => setCity(e.target.value)} aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? "p-city-err" : undefined} />
              {errors.city ? (
                <p id="p-city-err" className="mt-1 text-sm font-medium text-red">
                  {errors.city}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="p-address" className="mb-1 block text-sm font-semibold">
                Alamat
              </label>
              <input id="p-address" className="field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Jalan atau patokan" />
            </div>

            <div>
              <label htmlFor="p-owner" className="mb-1 block text-sm font-semibold">
                Nama pemilik yang tampil publik
              </label>
              <input id="p-owner" className="field" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? "p-owner-err" : undefined} />
              {errors.ownerName ? (
                <p id="p-owner-err" className="mt-1 text-sm font-medium text-red">
                  {errors.ownerName}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="p-phone" className="mb-1 block text-sm font-semibold">
                Nomor WhatsApp pemilik
              </label>
              <input id="p-phone" className="field" type="tel" inputMode="tel" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} aria-invalid={Boolean(errors.ownerPhone)} aria-describedby={errors.ownerPhone ? "p-phone-err" : undefined} placeholder="08xxxxxxxxxx" />
              {errors.ownerPhone ? (
                <p id="p-phone-err" className="mt-1 text-sm font-medium text-red">
                  {errors.ownerPhone}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="p-desc" className="mb-1 block text-sm font-semibold">
                Deskripsi
              </label>
              <textarea id="p-desc" className="field min-h-20" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ceritakan bangunan, suasana, dan siapa yang cocok menginap." />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="p-fac" className="mb-1 block text-sm font-semibold">
                Fasilitas
              </label>
              <input id="p-fac" className="field" value={facilities} onChange={(e) => setFacilities(e.target.value)} placeholder="Pisahkan dengan koma" />
            </div>
            <div>
              <label htmlFor="p-rules" className="mb-1 block text-sm font-semibold">
                Aturan (satu per baris)
              </label>
              <textarea id="p-rules" className="field min-h-24" rows={3} value={rules} onChange={(e) => setRules(e.target.value)} />
            </div>
            <div>
              <label htmlFor="p-syariah" className="mb-1 block text-sm font-semibold">
                Penanda syariah dan aturan gender
              </label>
              <textarea id="p-syariah" className="field min-h-24" rows={3} value={syariahFlags} onChange={(e) => setSyariahFlags(e.target.value)} placeholder="Contoh: Putri saja, Pintu terpisah, Tamu di ruang tamu" />
            </div>
          </div>

          {!isEdit ? (
            <fieldset className="rounded-lg border border-line bg-paper p-3">
              <legend className="px-1 text-sm font-semibold">Unit yang dibuat otomatis</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="p-floors" className="mb-1 block text-sm font-semibold">
                    {type === "rumah" ? "Jumlah rumah" : "Jumlah lantai"}
                  </label>
                  <input id="p-floors" className="field" type="number" inputMode="numeric" min={1} max={10} value={floors} onChange={(e) => setFloors(e.target.value)} aria-invalid={Boolean(errors.floors)} aria-describedby={errors.floors ? "p-floors-err" : undefined} />
                  {errors.floors ? (
                    <p id="p-floors-err" className="mt-1 text-sm font-medium text-red">
                      {errors.floors}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="p-perfloor" className="mb-1 block text-sm font-semibold">
                    {type === "rumah" ? "Per baris" : "Unit per lantai"}
                  </label>
                  <input id="p-perfloor" className="field" type="number" inputMode="numeric" min={1} max={20} value={perFloor} onChange={(e) => setPerFloor(e.target.value)} aria-invalid={Boolean(errors.perFloor)} aria-describedby={errors.perFloor ? "p-perfloor-err" : undefined} />
                  {errors.perFloor ? (
                    <p id="p-perfloor-err" className="mt-1 text-sm font-medium text-red">
                      {errors.perFloor}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="p-price" className="mb-1 block text-sm font-semibold">
                    Harga dasar per unit (Rp)
                  </label>
                  <input id="p-price" className="field" type="number" inputMode="numeric" min={0} step={50_000} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} aria-invalid={Boolean(errors.basePrice)} aria-describedby={errors.basePrice ? "p-price-err" : undefined} />
                  {errors.basePrice ? (
                    <p id="p-price-err" className="mt-1 text-sm font-medium text-red">
                      {errors.basePrice}
                    </p>
                  ) : null}
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">
                Kos dan penginapan diberi nomor lantai lalu nomor urut, misalnya 101, 102. Rumah sewa diberi huruf A, B, C. Harga periodik menyesuaikan jenis: bulanan untuk kos, tahunan untuk rumah, per malam untuk penginapan. Unit bisa diubah setelah properti dibuat.
              </p>
            </fieldset>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              {isEdit ? "Simpan perubahan info" : "Buat properti dan unit"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
