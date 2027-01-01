# R.U.M.O.H Scroll Story: style brief dan rundown

Sumber desain: `cinematic-scroll-websites` (Mossline: fly-in ke satu dunia, mendarat di data). Tidak memakai film atau gambar eksternal: seluruh dunia digambar di canvas dengan kode (lihat `references/media.md`, "Code instead of film").

## Style brief

- **Tema**: R.U.M.O.H, peta unit hunian di sekitar Kampus Unimal (Reuleut dan Bukit Indah). Perasaan: hangat, jujur, terukur.
- **Konsep**: satu rumoh Aceh (rumah panggung berkubah tanduk) di lanskap gading-hijau. Scroll mendorong kamera menembus pinto aceh ke denah 3 lantai bernomor kamar, lalu keluar ke peta dua kampus, lalu mendarat di kartu data dan panel pencarian.
- **Palet (dari DESIGN.md)**: gading `#f7f1e3` (latar), hijau tua `#1d4a38` (band, interior), ink `#1d1b17` (teks), kuningan `#c9a44c` (garis, pin, jendela hangat), merah `#b02a1e` hanya untuk pin kampus dan aksi utama.
- **Font**: Fraunces (display, sudah dipakai brand) + Plus Jakarta Sans (label dan UI). Tanpa font tambahan.
- **Penekanan teks**: tanpa sorotan kata; penekanan lewat bobot/posisi dan gerak masuk. Tanpa eyebrow pill di atas H1.
- **Bahasa latar per segmen**: luar (gading-hijau terang) → interior (hijau tua) → peta (gading terang) → kartu data (gading dengan halo) → panel.
- **Tanda tangan gerak**: pinto aceh sebagai bentuk gerbang: kamera menembusnya, peta terbuka dari bentuk itu, dan tirai menutup dengan bentuk yang sama.
- **Gerak latar**: kabut mengambang pelan di langit, pola lengkung pinto bergeser pelan di interior, garis pantai dan jalan tetap saat kamera peta bergeser. Tidak ada batang melintas.
- **Permukaan**: gradien langit (2 lapis) + kabut + bukit berlapis; interior gradien hijau + pola lengkung; peta gading + laut hijau muda + titik.
- **Gaya render objek**: flat vector bertepi tinta (satu keluarga).
- **Transisi**: push-through di pintu (bukan fade), arch-iris ke peta, arch-iris menutup ke panel.
- **Momen istimewa**: kamera menembus pinto aceh di tengah adegan pertama, sekali saja.

## Rundown (total ±640vh scroll)

| Rentang scroll | Kalimat / konten | Visual |
|---|---|---|
| 0.00–0.10 | H1: "Kamar mana yang kosong, kelihatan sampai nomor kamar" + satu baris: "Peta unit kos, rumah sewa, dan penginapan di sekitar Kampus Unimal." | Rumoh Aceh di lanskap, kabut bergerak, jendela hangat. Teks naik dan memudar saat pintu mulai terbuka. |
| 0.10–0.25 | (tanpa teks baru) | Kamera push-in menembus pinto aceh, daun pintu terbuka. |
| 0.25–0.50 | H2 kata per kata: "Tiap kamar punya nomor. Tiap nomor punya status." + "Status dihitung dari catatan pemilik, bukan ditebak." | Denah 3 lantai, 18 sel kamar muncul berurutan (angka kamar, status contoh: kosong, terisi, dipesan, belum dicek). Legenda kecil "Ilustrasi peta unit". |
| 0.52–0.84 | H2: "Dua kampus, dua kantong hunian" | Peta digambar dari koordinat asli: 57 listing bertitik, pin Kampus Reuleut (18 listing) dan Kampus Bukit Indah (38 listing), chip "19 listing belum ada koordinat". Kamera pan dari Reuleut ke Bukit Indah. |
| 0.74–0.90 | H2: "Yang tampil, dan yang tidak" + kartu kaca "Unit tercatat" dengan angka naik ke 86 + lima baris fitur | Peta meredup ke kertas; kartu data dan daftar fitur masuk. |
| 0.90–1.00 | (tanpa teks) | Tirai pinto aceh menutup ke gading, panel pencarian naik. |

## Data yang dipakai (asli dari Neon, 31 Des 2026)

76 listing, 86 unit, 13 gampong, 71 kos, 3 penginapan, 2 rumah sewa, 57 listing berkoordinat, 18 di radius 2,5 km Kampus Reuleut, 38 di radius 2,5 km Kampus Bukit Indah, 19 tanpa koordinat, 8 listing berharga, 0 kamar dikonfirmasi pemilik.

## Yang dikarang (diperlihatkan sebagai ilustrasi)

Hanya denah kamar di adegan interior (angka kamar 101–306 dan status contoh) karena data publik tidak memuat nomor kamar. Denah diberi label "Ilustrasi peta unit".
