import { addDays, addMonths, todayISO } from "./date";
import type { AvailabilityReport, Inquiry, Occupancy, Property, Unit } from "./types";

export interface AppState {
  properties: Property[];
  inquiries: Inquiry[];
  reports: AvailabilityReport[];
}

const T = todayISO();
const d = (n: number) => addDays(T, n);
const m = (n: number) => addMonths(T, n);

function occ(
  id: string,
  unitId: string,
  kind: Occupancy["kind"],
  start: string,
  end: string,
  status: Occupancy["status"],
  extra: Partial<Occupancy> = {},
): Occupancy {
  return { id, unitId, kind, start, end, status, ...extra };
}

function unit(
  propertyId: string,
  floor: number,
  number: string,
  price: number,
  overrides: Partial<Unit> = {},
): Unit {
  return {
    id: `${propertyId}-${number}`,
    propertyId,
    floor,
    number,
    kind: "room",
    capacity: 1,
    sizeSqm: 9,
    price,
    period: "month",
    deposit: price,
    bathroom: "dalam",
    facilities: ["WiFi", "Kasur", "Lemari"],
    published: true,
    ...overrides,
  };
}

function rooms(
  propertyId: string,
  floors: number,
  perFloor: number,
  basePrice: number,
  overrides: (floor: number, index: number) => Partial<Unit> = () => ({}),
): Unit[] {
  const out: Unit[] = [];
  for (let f = 1; f <= floors; f += 1) {
    for (let i = 1; i <= perFloor; i += 1) {
      const number = `${f}${String(i).padStart(2, "0")}`;
      const priceStep = (i - 1) * 25_000 + (f - 1) * 50_000;
      out.push(unit(propertyId, f, number, basePrice + priceStep, overrides(f, i)));
    }
  }
  return out;
}

function buildProperties(): Property[] {
  const p1 = "kos-kupi-darussalam";
  const p1Units = rooms(p1, 3, 6, 750_000, (floor, i) => ({
    bathroom: i === 6 ? "luar" : "dalam",
    sizeSqm: i === 6 ? 8 : floor === 1 ? 10 : 9,
    facilities:
      i === 6
        ? ["WiFi", "Kasur", "Lemari", "KM bersama"]
        : ["WiFi", "Kasur", "Lemari", "Meja", "KM dalam"],
    note: floor === 1 && i <= 2 ? "Dekat pintu masuk, cocok yang suka akses cepat." : undefined,
  }));
  const p1Occ: Occupancy[] = [
    occ("o1-101", `${p1}-101`, "lease", d(-120), d(45), "active", { tenantName: "Nurul A.", tenantPhone: "0812-0000-0001", rentAmount: 750_000, deposit: 750_000 }),
    occ("o1-102", `${p1}-102`, "lease", d(-60), d(160), "active", { tenantName: "Rahmi S.", tenantPhone: "0812-0000-0002", rentAmount: 750_000 }),
    occ("o1-103", `${p1}-103`, "lease", d(-30), d(4), "active", { tenantName: "Siti H.", tenantPhone: "0812-0000-0003", rentAmount: 775_000 }),
    occ("o1-104", `${p1}-104`, "lease", d(-45), d(120), "active", { tenantName: "Alya M.", tenantPhone: "0812-0000-0004", rentAmount: 800_000 }),
    occ("o1-105", `${p1}-105`, "lease", d(-10), d(200), "active", { tenantName: "Cut D.", tenantPhone: "0812-0000-0005", rentAmount: 825_000 }),
    occ("o1-201", `${p1}-201`, "lease", d(-20), d(90), "active", { tenantName: "Mona L.", tenantPhone: "0812-0000-0006", rentAmount: 875_000 }),
    occ("o1-202", `${p1}-202`, "lease", d(-90), d(2), "active", { tenantName: "Intan P.", tenantPhone: "0812-0000-0007", rentAmount: 875_000 }),
    occ("o1-204", `${p1}-204`, "lease", d(3), d(33), "pending", { tenantName: "Zulfa R.", tenantPhone: "0812-0000-0008", note: "Menunggu pembayaran deposit." }),
    occ("o1-301", `${p1}-301`, "lease", d(-15), d(180), "active", { tenantName: "Dara K.", tenantPhone: "0812-0000-0009", rentAmount: 950_000 }),
    occ("o1-303", `${p1}-303`, "block", d(-2), d(10), "active", { note: "Perbaikan atap dan saluran air." }),
    occ("o1-305", `${p1}-305`, "lease", d(-40), d(6), "active", { tenantName: "Fariha N.", tenantPhone: "0812-0000-0010", rentAmount: 1_000_000 }),
  ];

  const p2 = "rumoh-putri-ulee-kareng";
  const p2Units = rooms(p2, 2, 6, 650_000).map((u) => ({ ...u, bathroom: "luar" as const, facilities: ["WiFi", "Kasur", "Lemari", "KM bersama", "Dapur bersama"] }));
  const p2Occ: Occupancy[] = [
    occ("o2-101", `${p2}-101`, "lease", d(-70), d(50), "active", { tenantName: "Husna B.", tenantPhone: "0812-0000-0011", rentAmount: 650_000 }),
    occ("o2-102", `${p2}-102`, "lease", d(-25), d(185), "active", { tenantName: "Nadia F.", tenantPhone: "0812-0000-0012", rentAmount: 675_000 }),
    occ("o2-201", `${p2}-201`, "lease", d(-50), d(1), "active", { tenantName: "Wardah I.", tenantPhone: "0812-0000-0013", rentAmount: 700_000 }),
    occ("o2-203", `${p2}-203`, "lease", d(-1), d(4), "pending", { tenantName: "Salma U.", tenantPhone: "0812-0000-0014" }),
  ];

  const p3 = "kos-putra-lamtemen";
  const p3Units = rooms(p3, 2, 5, 500_000).map((u) => ({ ...u, facilities: ["WiFi", "Kasur", "Lemari", "Parkir motor"] }));
  const p3Occ: Occupancy[] = [
    occ("o3-101", `${p3}-101`, "lease", d(-80), d(40), "active", { tenantName: "Ridwan M.", tenantPhone: "0812-0000-0015", rentAmount: 500_000 }),
    occ("o3-102", `${p3}-102`, "lease", d(-15), d(195), "active", { tenantName: "Fajar A.", tenantPhone: "0812-0000-0016", rentAmount: 525_000 }),
    occ("o3-201", `${p3}-201`, "lease", d(-5), d(5), "active", { tenantName: "Iqbal T.", tenantPhone: "0812-0000-0017", rentAmount: 550_000 }),
    occ("o3-202", `${p3}-202`, "block", d(-1), d(6), "active", { note: "Kunci hilang, menunggu penggantian." }),
  ];

  const p4 = "rumah-sewa-lambaro";
  const p4Units: Unit[] = ["A", "B", "C", "D"].map((letter, idx) =>
    unit(p4, 1, letter, 12_000_000 + idx * 2_000_000, {
      kind: "house",
      capacity: 4,
      sizeSqm: 45 + idx * 5,
      period: "year",
      deposit: 2_000_000,
      bathroom: "dalam",
      facilities: ["2 kamar tidur", "Ruang tamu", "Dapur", "KM dalam", "Parkir mobil", "Air sumur bor"],
      note: letter === "A" ? "Baru dicat ulang." : undefined,
    }),
  );
  const p4Occ: Occupancy[] = [
    occ("o4-A", `${p4}-A`, "lease", d(-200), d(165), "active", { tenantName: "Keluarga Surya", tenantPhone: "0812-0000-0018", rentAmount: 12_000_000, deposit: 2_000_000 }),
    occ("o4-C", `${p4}-C`, "lease", d(-40), d(25), "active", { tenantName: "Keluarga Putra", tenantPhone: "0812-0000-0019", rentAmount: 16_000_000, deposit: 2_000_000 }),
    occ("o4-D", `${p4}-D`, "lease", d(10), d(375), "pending", { tenantName: "Keluarga Nisa", tenantPhone: "0812-0000-0020", note: "Jadwal serah kunci minggu depan." }),
  ];

  const p5 = "homestay-sabang";
  const p5Units = rooms(p5, 2, 4, 350_000, (floor, i) => ({
    period: "night" as const,
    deposit: 0,
    capacity: 2,
    sizeSqm: floor === 2 ? 18 : 14,
    facilities: ["AC", "WiFi", "Kasur queen", "KM dalam", "Air panas", "Teras"],
    note: i === 4 ? "Menghadap laut." : undefined,
  })).map((u) => ({
    ...u,
    price: 350_000 + (u.floor - 1) * 100_000 + (Number(u.number.slice(1)) - 1) * 50_000,
  }));
  const p5Occ: Occupancy[] = [
    occ("o5-101", `${p5}-101`, "booking", d(-2), d(2), "active", { tenantName: "Tamu A", tenantPhone: "0812-0000-0021", rentAmount: 350_000 }),
    occ("o5-102", `${p5}-102`, "booking", d(2), d(5), "active", { tenantName: "Tamu B", tenantPhone: "0812-0000-0022", rentAmount: 400_000 }),
    occ("o5-201", `${p5}-201`, "booking", d(0), d(3), "pending", { tenantName: "Tamu C", tenantPhone: "0812-0000-0023" }),
    occ("o5-203", `${p5}-203`, "booking", d(1), d(4), "active", { tenantName: "Tamu D", tenantPhone: "0812-0000-0024", rentAmount: 550_000 }),
  ];

  const p6 = "asrama-putri-darussalam";
  const p6Units = rooms(p6, 2, 4, 550_000).map((u) => ({
    ...u,
    capacity: 2,
    kind: "room" as const,
    bathroom: "bersama" as const,
    facilities: ["WiFi", "2 kasur", "Lemari", "KM bersama", "Ruang belajar", "Dapur bersama"],
    sizeSqm: 14,
  }));
  const p6Occ: Occupancy[] = [
    occ("o6-101", `${p6}-101`, "lease", d(-100), d(80), "active", { tenantName: "Siti Rahma", tenantPhone: "0812-0000-0025", rentAmount: 550_000 }),
    occ("o6-102", `${p6}-102`, "lease", d(-50), d(130), "active", { tenantName: "Aisyah Putri", tenantPhone: "0812-0000-0026", rentAmount: 575_000 }),
    occ("o6-201", `${p6}-201`, "lease", d(-30), d(3), "active", { tenantName: "Fatimah Z.", tenantPhone: "0812-0000-0027", rentAmount: 625_000 }),
  ];

  return [
    {
      id: p1,
      slug: p1,
      name: "Rumoh Kupi Darussalam",
      type: "kos",
      ownerName: "Hj. Cut Marlina",
      ownerPhone: "6281200000101",
      ownerVerified: true,
      gampong: "Kopelma Darussalam",
      district: "Syiah Kuala",
      city: "Banda Aceh",
      address: "Jalan Kayee Adang, dekat gerbang USK",
      lat: 5.568,
      lng: 95.341,
      genderPolicy: "putri",
      syariahFlags: ["Putri saja", "Pintu terpisah", "Tamu di ruang tamu"],
      facilities: ["WiFi", "Dapur bersama", "Ruang tamu", "Parkir motor", "Air 24 jam", "Mesin cuci"],
      rules: ["Tamu hanya sampai ruang tamu", "Jam tenang 22.00", "Dilarang merokok di kamar"],
      description:
        "Kos putri tiga lantai di Kopelma Darussalam. Enam kamar per lantai, kamar mandi dalam kecuali kamar ujung, dan dapur bersama di lantai satu. Cocok untuk mahasiswi USK dan UIN Ar-Raniry.",
      confirmedAt: d(-2),
      capGampong: { keuchik: "Muhammad Nasir", gampong: "Kopelma Darussalam", verifiedAt: d(-10) },
      units: p1Units,
      occupancies: p1Occ,
    },
    {
      id: p2,
      slug: p2,
      name: "Rumoh Putri Ulee Kareng",
      type: "kos",
      ownerName: "Ibu Nurhayati",
      ownerPhone: "6281200000102",
      ownerVerified: true,
      gampong: "Ulee Kareng",
      district: "Ulee Kareng",
      city: "Banda Aceh",
      address: "Jalan Lamteh, 300 meter dari meunasah",
      lat: 5.548,
      lng: 95.339,
      genderPolicy: "putri",
      syariahFlags: ["Putri saja", "Dekat meunasah", "Mahram untuk tamu"],
      facilities: ["WiFi", "Dapur bersama", "KM bersama", "Parkir motor", "Air 24 jam"],
      rules: ["Tamu laki-laki hanya di antar jemput di depan pagar", "Jam tenang 22.00", "Iuran kebersihan Rp 10.000 per bulan"],
      description:
        "Kos putri dua lantai yang tenang di Ulee Kareng. Semua kamar memakai kamar mandi bersama di tiap lantai, dapur bersama di lantai satu, dan berjalan kaki tiga menit ke meunasah.",
      confirmedAt: d(-1),
      capGampong: { keuchik: "Ibrahim Yusuf", gampong: "Ulee Kareng", verifiedAt: d(-20) },
      units: p2Units,
      occupancies: p2Occ,
    },
    {
      id: p3,
      slug: p3,
      name: "Kos Putra Lamtemen",
      type: "kos",
      ownerName: "Bapak Iskandar",
      ownerPhone: "6281200000103",
      ownerVerified: false,
      gampong: "Lamtemen Timur",
      district: "Darul Imarah",
      city: "Aceh Besar",
      address: "Jalan Soekarno-Hatta, Lamtemen Timur",
      lat: 5.531,
      lng: 95.325,
      genderPolicy: "putra",
      syariahFlags: [],
      facilities: ["WiFi", "Parkir motor", "Ruang parkir luas"],
      rules: ["Tidak untuk pasangan", "Jam tenang 23.00"],
      description:
        "Kos putra dekat jalur utama Soekarno-Hatta. Dua lantai, lima kamar per lantai, parkir motor luas, dan akses cepat ke kampus.",
      confirmedAt: d(-20),
      units: p3Units,
      occupancies: p3Occ,
    },
    {
      id: p4,
      slug: p4,
      name: "Rumah Sewa Lambaro",
      type: "rumah",
      ownerName: "Bapak Rahmat",
      ownerPhone: "6281200000104",
      ownerVerified: true,
      gampong: "Lambaro",
      district: "Ingin Jaya",
      city: "Aceh Besar",
      address: "Perumahan Lambaro Permai, blok B",
      lat: 5.556,
      lng: 95.309,
      genderPolicy: "keluarga",
      syariahFlags: ["Keluarga", "Akses terpisah dengan tetangga"],
      facilities: ["Parkir mobil", "Air sumur bor", "Listrik 1300 VA", "Halaman belakang"],
      rules: ["Kontrak minimum 1 tahun", "Deposit 2 juta, dikembalikan saat serah terima", "Peliharaan dengan izin pemilik"],
      description:
        "Empat unit rumah sewa di Lambaro dengan tipe setara. Tiap unit punya dua kamar tidur, ruang tamu, dapur, kamar mandi dalam, dan parkir mobil di depan unit. Status unit per rumah nomor A sampai D.",
      confirmedAt: d(-4),
      units: p4Units,
      occupancies: p4Occ,
    },
    {
      id: p5,
      slug: p5,
      name: "Homestay Sabang",
      type: "penginapan",
      ownerName: "Keluarga Yusuf",
      ownerPhone: "6281200000105",
      ownerVerified: true,
      gampong: "Iboih",
      district: "Sukakarya",
      city: "Sabang",
      address: "Jalan Iboih, 200 meter dari dermaga",
      lat: 5.887,
      lng: 95.258,
      genderPolicy: "keluarga",
      syariahFlags: ["Keluarga", "Tamu laki-laki dan perempuan di unit terpisah"],
      facilities: ["AC", "WiFi", "Air panas", "Teras", "Parkir motor", "Antar jemput dermaga"],
      rules: ["Check-in 14.00, check-out 12.00", "Tamu menginap hanya yang tercatat", "Dilarang membawa alkohol"],
      description:
        "Homestay dua lantai di Iboih, Sabang. Empat kamar per lantai dengan kamar mandi dalam, air panas, dan teras. Harga per malam, bisa dipesan untuk tanggal tertentu.",
      confirmedAt: d(-3),
      seasonalNote: "Meugang dan libur panjang: konfirmasi ketersediaan lebih awal karena pemesanan naik cepat.",
      units: p5Units,
      occupancies: p5Occ,
    },
    {
      id: p6,
      slug: p6,
      name: "Asrama Putri Darussalam",
      type: "kos",
      ownerName: "Yayasan Al-Munawwarah",
      ownerPhone: "6281200000106",
      ownerVerified: true,
      gampong: "Kopelma Darussalam",
      district: "Syiah Kuala",
      city: "Banda Aceh",
      address: "Jalan Lingkar Kampus, seberang dayah",
      lat: 5.571,
      lng: 95.348,
      genderPolicy: "putri",
      syariahFlags: ["Putri saja", "Pemisahan akses", "Tamu di ruang tamu", "Dekat dayah"],
      facilities: ["WiFi", "Ruang belajar", "Dapur bersama", "KM bersama", "Laundry mingguan"],
      rules: ["Tamu perempuan di ruang tamu sampai 21.00", "Wajib lapor menginap di luar asrama", "Jam tenang 21.30"],
      description:
        "Asrama putri dua lantai dengan dua kasur per kamar, ruang belajar bersama, dan pengelola yang tinggal di lokasi. Dekat kampus dan dayah.",
      confirmedAt: d(-6),
      capGampong: { keuchik: "Muhammad Nasir", gampong: "Kopelma Darussalam", verifiedAt: d(-12) },
      units: p6Units,
      occupancies: p6Occ,
    },
  ];
}

export function seedState(): AppState {
  return {
    properties: buildProperties(),
    inquiries: [],
    reports: [],
  };
}
