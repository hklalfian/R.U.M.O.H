# R.U.M.O.H Design Direction

Identitas visual untuk R.U.M.O.H (Rental Units Marketplace for Owners & Home-seekers) by RATANA. Prototipe ini memakai data contoh di peramban.

Dial: ENERGY 2 / RHYTHM 3 / MOTION 1

Reading this as: marketplace properti lokal untuk pencari kos dan pemilik di Aceh, dengan bahasa visual gading, hijau tua, dan lengkung pinto aceh; energi tenang tetapi khas, ritme section bervariasi, gerak hanya untuk umpan balik.

## Alasan keputusan

- **Gading (#F7F1E3) dan hijau tua (#1D4A38)**: warna rumah Aceh dan lingkungan meunasah; terasa hangat, bukan permukaan SaaS biru-ungu.
- **Aksen merah (#B02A1E)** dipakai hanya untuk satu hal: identitas dan aksi utama (tombol utama, titik pada logotype, penanda merek). Bukan untuk dekorasi tersebar.
- **Kuningan (#7A5A12 untuk teks, #D9B65C untuk garis halus)**: ukiran kuningan dan pinto aceh, dipakai tipis sebagai bingkai.
- **Tipografi**: Fraunces untuk judul (serif hangat, terasa seperti ukiran kayu dan warisan rumoh), Plus Jakarta Sans untuk antarmuka (buatan Indonesia, bersih, angka mudah dibaca).
- **Logotype**: hanya logotype teks "R.U.M.O.H" dalam Fraunces, titik sebagai aksen merah, keterangan kecil "by RATANA". Tidak ada simbol tambahan yang diklaim sebagai logo resmi.
- **Motif identitas**: lengkung pinto aceh, satu motif yang diulang pada bingkai peta unit, hero, dan pemisah section. Pola ini fungsional: menandai "bangunan/rumah" dan memberi karakter Aceh.
- **Tanpa foto stok**: setiap properti memakai peta unit asli dari datanya sebagai visual, sehingga informasi dan visual adalah hal yang sama.
- **Tema terang saja**: permukaan gading adalah bagian dari identitas kertas dan rumah; tidak ada alasan untuk tema gelap di prototipe ini.
- **Status unit selalu berwarna + label teks**: hijau (tersedia), biru (segera kosong), kuning (dipesan), merah (terisi), abu (perbaikan). Warna tidak pernah berdiri sendiri.
- **Ikon**: set SVG buatan sendiri dengan makna langsung (pintu, tempat tidur, kunci, pin lokasi, WhatsApp), bukan pustaka ikon default.
- **Kartu properti tidak identik**: baris properti menampilkan peta unit mini sebagai fokus, kartu informasi memakai lengkung pinto aceh di sisi atas.

## Palet

| Token | Nilai | Pakai |
|---|---|---|
| gading | #F7F1E3 | latar halaman |
| surface | #FFFCF5 | kartu, dialog |
| ink | #1D1B17 | teks utama |
| muted | #5B5347 | teks sekunder (cek kontras AA) |
| line | #DED4BF | garis pemisah |
| hijau | #1D4A38 | band, tombol sekunder, permukaan gelap |
| hijau-dark | #143528 | hover hijau |
| hijau-tint | #E4EDE6 | latar lembut |
| merah | #B02A1E | aksen dan tombol utama |
| merah-dark | #8E2118 | hover merah |
| kuningan | #7A5A12 | label kuningan di latar terang |
| kuningan-line | #C9A44C | garis ornamen |

Status:

| Status | Latar | Teks | Garis |
|---|---|---|---|
| tersedia | #E2F0E7 | #17553A | #2F7D5B |
| segera-kosong | #E3EEF6 | #1B4F75 | #2E6B99 |
| dipesan | #F7ECD3 | #6E4A00 | #A87B1E |
| terisi | #F6E1DE | #86221B | #B03A30 |
| perbaikan | #EAE6DE | #4E4A42 | #7A7468 |

## Gerak

MOTION 1 untuk antarmuka aplikasi: hanya transisi hover/fokus dan buka-tutup dialog, tanpa animasi berulang.

Beranda memakai satu pengecualian terarah: scroll story di `components/ScrollStory.tsx` (MOTION 2, hanya di beranda). Enam klip video hasil AI (rumah Aceh, pinto aceh, lorong kos, kamar, udara kampus, dan latar udara peta) di-scrub oleh posisi scroll, tanpa autoplay dan tanpa loop waktu. Babak peta membuka klip udara lewat lengkung pinto aceh, lalu menimpa peta skematik (grid 1 km, rute kampus, cincin radius, titik listing) yang digambar canvas dari data Neon. Pada `prefers-reduced-motion: reduce`, klip disembunyikan dan cerita tampil sebagai bagian statis berurutan.

Klip di `public/story/` dibuat lewat ZSky (gambar lalu animasi gambar, 5 detik, 1280×720) dan di-encode ulang `scripts/encode-story.sh`: H.264 24 fps, tanpa audio, keyframe tiap 0,5 detik (`-g 12`, `-bf 0`), `+faststart`, plus poster JPEG. Sumber mentah `.raw.mp4` dan `.webp` ada di `cache/story-raw/` (tidak ikut deploy).

## Aksesibilitas

- Kontras teks AA dihitung dengan skrip kontras untuk semua pasangan yang dipakai.
- Fokus memakai cincin ganda terang-gelap agar terlihat di latar gading maupun hijau.
- Target sentuh minimal 44px, field formulir 16px di ponsel.
- Semua dialog memakai elemen `<dialog>` native (fokus terkurung, Escape menutup, fokus kembali ke pemicu).
