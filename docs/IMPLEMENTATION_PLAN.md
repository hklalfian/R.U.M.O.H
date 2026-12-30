# RUMOH: Implementation Plan

**Rental Units Marketplace for Owners & Home-seekers**: by RATANA
*"Rumoh" adalah bahasa Aceh untuk rumah.*

---

## 0. Insight utama

Ketersediaan real-time tidak bisa dijamin kalau data hanya diisi manual oleh pemilik saat listing. Moat-nya adalah **owner-side occupancy tool**: pemilik memakai RUMOH untuk mencatat penyewa & status kamar ("buku kos digital"), lalu marketplace publik adalah produk turunan gratis. Data ketersediaan akurat "gratis" dan listing tetap hidup.

**Strategi: Owner-first, marketplace-second. Aceh-first, Indonesia-second.**

---

## 1. Identitas: RUMOH = Rumah dalam Bahasa Aceh

Nama produknya sendiri sudah menjadi positioning: **RUMOH** otentik Aceh, bukan template nasional.

- **Wordmark**: "RUMOH" dengan lengkung **pinto aceh** sebagai huruf O / bingkai logo.
- **Tagline**: *"Rumoh Aceh, gampong punya data, rakyat punya pilihan."*
- **Sub-brand modul**: **Cap Gampong** (verifikasi), **Kupiah** (reputasi), **Meugang Mode** (musim ramai), **Rumoh Syariah** (filter & indeks).
- **Bahasa**: UI utama Bahasa Indonesia; label & istilah lokal Aceh dipakai konsisten: *rumoh, gampong, meunasah, keuchik, dayah, kupiah, meugang, pinto aceh, bungong jeumpa, warung kupi*. Opsi "Basa Aceh" untuk label navigasi (bukan terjemahan mesin).
- **Domain**: `rumoh.id` (cadangan `rumoh.aceh.id`, `rumohaceh.id`).
- **Prinsip**: identitas Aceh harus terasa di **produk** (fitur, verifikasi, bahasa, desain), bukan sekadar tempelan motif.

---

## 2. Posisi produk

Tiga vertikal dalam satu platform:

| Vertikal | Unit | Siklus | Contoh |
|---|---|---|---|
| Kos / asrama / co-living / **dayah** | Kamar (opsional bed) | Bulanan | Kos putri 12 kamar |
| Rumah sewa / kontrakan | 1 unit rumah | Bulanan/tahunan | Kontrakan 2 kamar |
| Penginapan sementara | 1 unit/rumah/villa | Harian | Homestay, guesthouse, rumah wisata |

Pembeda: **peta unit per bangunan**: user melihat kamar nomor berapa yang kosong/terisi/dipesan/perbaikan, lengkap dengan detail tiap unit, tanpa pernah melihat identitas penghuni.

---

## 3. Prinsip Syariah & privasi asimetris (hard rule)

Aceh punya konteks qanun syariah: jadikan itu **fitur**, bukan beban:

- **Filter & label syariah**: `kos putra` / `kos putri` / `keluarga`, pemisahan pintu/akses, mahram policy untuk penginapan, "dekat meunasah/dayah", "lingkungan syariah".
- **Rumoh Syariah Index**: skor 0–100 dari atribut terverifikasi (pemisahan gender, akses, aturan tamu, fasilitas ibadah, kebijakan penghuni). Ditampilkan sebagai badge, bukan klaim.
- **Privasi publik vs privat**:
  - Publik: nama pemilik/pengelola, identitas properti, status & jadwal ketersediaan unit, harga, fasilitas, media.
  - Privat (hanya pemilik + admin): nama/telepon/KTP penyewa, isi lease, catatan pembayaran.
- **Enforcement di Postgres RLS**, public API hanya membaca view terproyeksi (`v_unit_public`): bukan tabel lease.
- Kepatuhan **UU PDP 27/2022**: data minimization, consent, enkripsi dokumen KYC, retensi terbatas. Untuk kos syariah, data penghuni tetap tidak pernah keluar dari owner.

---

## 4. Model data inti

```mermaid
erDiagram
  PROFILES ||--o{ PROPERTIES : owns
  PROFILES ||--o{ INQUIRIES : sends
  GAMPONGS ||--o{ PROPERTIES : contains
  PROPERTIES ||--o{ FLOORPLANS : has
  PROPERTIES ||--o{ UNITS : contains
  FLOORPLANS ||--o{ HOTSPOTS : has
  UNITS ||--o{ HOTSPOTS : mapped_to
  UNITS ||--o{ OCCUPANCIES : has
  UNITS ||--o{ UNIT_MEDIA : has
  UNITS ||--o{ INQUIRIES : about
  UNITS ||--o{ AVAILABILITY_REPORTS : claimed_by
```

### Tabel utama

**profiles**: user, role (`seeker|owner|admin`), phone, kyc_status, verified_at.

**gampongs**: name, district, city, keuchik_name, polygon `geography`, verified_at. *Kunci identitas Aceh: level desa.*

**properties**: owner_id, gampong_id, type (`kos|house|lodging`), name, slug, alamat, `geog geography(Point,4326)`, deskripsi, aturan (jsonb), gender_policy (`putra|putri|campur`), syariah_flags jsonb, status publish, verified_at, verified_by_keuchik, published_at.

**units**: property_id, block, floor, unit_number (unik per property), kind (`room|bed|house|villa`), capacity, size_sqm, price_amount, price_period (`night|month|year`), deposit, attributes jsonb, amenities, bathroom_type, gender_rule, sort_order, published.

**unit_media** / **property_media**: url, type, caption, sort.

**floorplans** + **hotspots**: gambar denah per lantai; hotspot (x,y,w,h) → unit_id.

**occupancies** (PRIVAT, sumber kebenaran): unit_id, kind (`lease|booking|block`), period `daterange`, status (`pending|active|ended|cancelled`), tenant_* (nama, phone, ktp_ref: null untuk booking/block), rent_amount, deposit, notes, created_by.

**inquiries**: unit_id, seeker_id, message, type (`tanya|survei`), status, wa_clicked_at.

**availability_reports**: unit_id, reporter_id, note, resolved_at.

**favorites**, **reviews (skala Kupiah)**, **kyc_documents**, **audit_logs**.

### Kenapa satu tabel `occupancies`?
Lease (kos/rumah) dan booking (penginapan) sama-sama menempati rentang waktu. Satu tabel → satu sumber kebenaran, satu exclusion constraint, satu engine ketersediaan.

---

## 5. Engine ketersediaan

Ketersediaan **diturunkan**, bukan flag manual:

- **Tersedia** 🟢: tidak ada occupancy aktif yang beririsan dengan hari ini.
- **Dipesan** 🟡: ada occupancy `pending`/booking terkonfirmasi mulai nanti.
- **Terisi** 🔴: ada lease aktif yang mencakup hari ini.
- **Perbaikan/nonaktif** ⚪: block atau unit unpublished.
- **Segera kosong** 🔵: tersedia mulai < N hari.

```sql
create extension if not exists btree_gist;

alter table occupancies
  add constraint occupancies_no_overlap
  exclude using gist (unit_id with =, period with &&)
  where (status in ('pending','active'));
```

- Kos bulanan → `period` dibulatkan ke bulan; penginapan → harian (half-open `[)`).
- Constraint mencegah double-booking di level database, aman dari race condition.
- View `v_unit_public`: status + `next_available_on`, tanpa kolom tenant.
- View `v_property_availability`: hitungan kosong/total per properti.
- Refresh via trigger / materialized view; realtime opsional (polling 30–60s dulu).

---

## 6. Stack & arsitektur

| Layer | Pilihan | Alasan |
|---|---|---|
| Frontend | Next.js 15 App Router + TS + Tailwind + shadcn/ui | SSR untuk SEO listing; PWA |
| Backend/DB | Supabase (Postgres + PostGIS + Auth + Storage + Realtime + RLS) | Cepat, RLS kuat, sesuai ekosistem RATANA |
| Search | Postgres FTS (`pg_trgm`/`tsvector`) + PostGIS `ST_DWithin` | Cukup untuk MVP; Meilisearch nanti |
| Peta | MapLibre + OSM/MapTiler; Google Places utk geocoding | Hemat biaya, akurasi alamat |
| Pembayaran | Midtrans Snap (QRIS/VA/e-wallet): mendukung QRIS bank lokal | Standar Indonesia |
| Media | Supabase Storage + image transform | WebP/resize on the fly |
| Notifikasi | WhatsApp deeplink + WA API / push | Komunikasi utama pasar Indonesia |
| Jobs | pg_cron / Edge Functions | reminder, freshness decay |
| Observability | Sentry + PostHog | error + funnel |

**Modul:** `apps/web` (route groups `(public)`, `(seeker)`, `(owner)`, `(admin)`, `(gampong)`) + `packages/db` + `packages/ui`.

---

## 7. Design language: Rumoh Aceh modern

- **Palet**: gading/putih bersih, hijau tua Islami, aksen **merah & hitam** (warna bendera Aceh) untuk CTA/status, emas kuningan untuk ukir halus. Status unit tetap pakai warna fungsional (hijau/kuning/merah/abu) dengan ikon + label.
- **Motif**: lengkung **pinto aceh** untuk frame kartu & header; **pucuk rebung** dan **bungong jeumpa** sebagai pola tipis (opacity rendah) di background/section; **rumoh panggung** (rumah panggung Aceh) sebagai metafora visual bangunan bertingkat: unit ditumpuk per lantai.
- **Ilustrasi dikerjakan seniman Aceh** (program "Rumoh Creator"): bukan clipart generik; kredit nama kreator di halaman Tentang.
- **Peta unit**: tampilan "tampak depan rumoh": grid per lantai, tiap kamar bernomor & berwarna; klik → detail unit. Ini layar ikonik produk.
- **Aksesibilitas**: kontras AA, tap target ≥ 44px, font lokal-friendly (Plus Jakarta Sans / Inter fallback), dukungan teks panjang.

---

## 8. Alur UX utama

### Seeker
1. **Cari**: peta + list, filter: jenis, harga, periode, gender & syariah, fasilitas, "tersedia sekarang", tanggal check-in, radius kampus/kantor.
2. **Detail properti**: hero, info pemilik (nama + badge terverifikasi + Cap Gampong), denah interaktif berwarna, daftar unit + harga/spesifikasi, galeri per kamar, badge "dikonfirmasi X hari lalu".
3. **Tanya / jadwalkan survei**: form atau WhatsApp deeplink dengan pesan menyebut nomor kamar.
4. **Simpan favorit**, **lapor data tidak akurat**.

### Owner
1. **Onboarding**: daftar → verifikasi → buat properti → generate kamar massal (mis. lantai 1: 101–110) → upload foto & denah → publish.
2. **Dashboard**: grid unit berwarna, toggle status, catat penyewa/lease (privat), blokir kamar, kalender okupansi.
3. **Shareable brochure**: link publik `rumoh.id/b/<slug>` berisi peta ketersediaan, siap kirim ke WhatsApp/IG. **Loop viral.**
4. **Tools retensi**: pengingat sewa (WA), catatan pembayaran, laporan okupansi.

### Keuchik / Gampong (modul baru khas Aceh)
- Dashboard desa: jumlah kos/rumah sewa di gampong, tingkat kekosongan, verifikasi listing warga, cetak brosur gampong + QR.
- Gampong dapat peta publik sendiri: `rumoh.id/g/<gampong>`.

### Admin
Verifikasi KYC & bukti kepemilikan, moderasi laporan, dispute, audit log.

---

## 9. Fitur pembeda & kreativitas produk

Urutan prioritas nilai:

1. **Peta unit / stack bangunan**: denah interaktif + warna status; wow factor utama.
2. **Cap Gampong**: verifikasi properti oleh keuchik/perangkat gampong (unggah surat/stempel + validasi). Trust layer yang tidak dimiliki pemain nasional, dan sekaligus distribusi bottom-up.
3. **Rumoh Syariah Index & filter syariah**: pencarian kos putra/putri/mahram-friendly; relevan solo di Aceh.
4. **Shareable availability brochure**: growth loop organik via WA/IG.
5. **Freshness badge**: "dikonfirmasi 2 hari lalu" + auto-decay ke "perlu konfirmasi".
6. **Kalender Adat & Meugang Mode**: owner dapat peringatan musim ramai (lihat §11).
7. **Owner lease manager**: data akurat + retensi.
8. **Unit timeline (Gantt)**: kapan kamar kosong berikutnya.
9. **Crowd report**: koreksi ketersediaan oleh pencari.
10. **Kupiah Score**: rating 5-kupiah untuk pemilik/properti (bukan bintang), dengan ulasan terverifikasi setelah survei.

---

## 10. Kepercayaan: Cap Gampong + Syariah + Freshness

- **Verifikasi berlapis**: KYC pemilik → bukti kepemilikan (KK/IMB/PBB) → **Cap Gampong (keuchik)** → geotag foto → badge.
- **Health score** per listing: makin lama tidak dikonfirmasi, makin turun ranking & muncul warning.
- Owner diprompt konfirmasi berkala (mingguan/bulanan).
- Laporan "sudah terisi" → notifikasi ke owner + turunkan badge.
- **KPI utama: availability accuracy.**

---

## 11. Kalender Adat & Meugang Mode (kreativitas operasional)

Aceh punya ritme musiman khas yang mempengaruhi okupansi: jadikan data + fitur:

- **Meugang** (sebelum Ramadan, Idul Adha, Idul Fitri) → lonjakan penginapan & rumah sewa.
- **Ramadan**: mahasiswa pulang → kamar kosong; kebutuhan sewa bulanan/harian untuk keluarga & pendatang.
- **Idul Fitri/mudik**: homestay & kontrakan penuh.
- **Event lokal**: wisuda USK/UIN Ar-Raniry, Pekan Kebudayaan Aceh (PKA), event Sabang, MICE Banda Aceh.
- Fitur: owner set **mode musim** (harga/availability khusus rentang tanggal), dashboard prediksi sederhana, banner "Meugang Mode" di listing yang relevan, notifikasi WA H-14.

---

## 12. Geografi & go-to-market: mulai dari Gampong, bukan jabodetabek

- **Fase 1**: koridor **Darussalam / Kopelma** (USK, UIN Ar-Raniry, mahasiswa & dosen) + Aceh Besar (Lamtemen, Lambaro).
- **Fase 2**: Banda Aceh kota (Ulee Kareng, Lampulo), lalu **Sabang** untuk penginapan wisata (diving/homestay).
- **Fase 3**: Lhokseumawe, Langsa, Takengon (Danau Laut Tawar), Meulaboh.

**Kanal distribusi kreatif:**
- **Keuchik & meunasah**: sosialisasi gampong, brosur QR di papan meunasah/balai desa.
- **Warung kupi** ikonik sebagai titik QR & ambassador lokal.
- **Kampus**: ambassador mahasiswa USK/UIN, kerja sama BEM.
- **Dayah**: digitalisasi asrama/dayah (kos santri).
- **Mitra finansial/lembaga**: Bank Aceh/BSI untuk QRIS & literasi; Baitul Mal untuk program bantuan sewa (data gampong membantu penyaluran): *fase lanjut*.
- **Rumoh Creator**: kolaborasi seniman/ilustrator Aceh untuk aset visual dan mural di kampus.

---

## 13. Pencarian & SEO lokal

- Slug: `kos-putri-darussalam-banda-aceh`, `kontrakan-2-kamar-ulee-kareng`.
- Structured data schema.org (Accommodation/Offer), sitemap, SSR.
- Normalisasi harga per bulan/tahun/malam, deposit, include listrik/air.
- "Dekat USK/UIN" via PostGIS `ST_DWithin`; landmark lokal: Masjid Raya Baiturrahman, Ulee Lheue, Museum Tsunami.
- Halaman gampong (`rumoh.id/g/...`) → SEO long-tail desa.

---

## 14. Roadmap

| Fase | Durasi | Deliverable |
|---|---|---|
| 0. Discovery | 1 minggu | Finalisasi skema, wawancara 3–5 pemilik + 1 keuchik, taksonomi fasilitas & syariah |
| 1. Fondasi | 1–2 minggu | Repo, auth, Supabase, migrasi + RLS, design system + motif Aceh |
| 2. Owner core | 2 minggu | CRUD properti/unit, generate massal, status, foto, brochure + peta unit |
| 3. Seeker discovery | 2 minggu | Search, peta, filter (termasuk syariah), detail publik, inquiry/WA |
| 4. Cap Gampong & modul Gampong | 1 minggu | Verifikasi keuchik, dashboard & halaman gampong |
| 5. Booking & bayar | 1–2 minggu | Range tanggal + exclusion constraint, Midtrans (penginapan) |
| 6. Trust, kalender & admin | 1–2 minggu | KYC, freshness, laporan, Kalender Adat, admin panel, audit |
| 7. Realtime & polish | 1 minggu | Realtime/polling, PWA, notifikasi, analytics |
| 8. Launch | 2 minggu+ | Seed supply Darussalam, akuisisi pemilik, growth |

Solo dev? Potong pembayaran dari MVP; mulai dari pra-booking/inquiry. Target launch: 1 kawasan kampus dulu.

---

## 15. Monetisasi

- **Gratis** listing dasar + tools owner inti.
- **Pro subscription**: multi-bangunan, analitik, pengingat sewa WA, brochure custom, featured.
- **Komisi** 2–5% untuk booking penginapan.
- **Featured listing** / iklan lokal.
- **B2G** (fase lanjut): dashboard gampong premium / data agregat untuk pemda & Baitul Mal.

---

## 16. Keputusan yang perlu diputuskan

| Keputusan | Rekomendasi |
|---|---|
| Vertikal pertama | **Kos** di koridor Darussalam: kepadatan multi-unit tinggi, peta unit paling terasa |
| Bahasa | Indonesia dulu; label Aceh konsisten; opsi Basa Aceh untuk navigasi |
| Login | Google/email untuk pencari; WhatsApp/phone OTP untuk pemilik |
| Payment di MVP | **Tidak dulu**: inquiry/survei + WA; tambah Midtrans di fase 5 |
| Auth/DB | Supabase (boring-safe, sesuai ekosistem) |
| Granularitas awal | Room-level; bed-level (dayah/asrama) opsional nanti |
| Cap Gampong | **Ya, masuk MVP**: pembeda utama & kanal distribusi |
| Token/brand | "RUMOH" + pinto aceh; tagline & ilustrasi oleh seniman Aceh (Rumoh Creator) |

---

*Dokumen ini adalah titik awal; iterasi setelah keputusan di bagian 16.*
