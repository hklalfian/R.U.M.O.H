import Link from "next/link";
import { IconCheck, IconSeal, IconShield, IconWarning } from "@/components/icons";

export const metadata = {
  title: "Tentang prototipe R.U.M.O.H",
};

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tentang R.U.M.O.H</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        R.U.M.O.H (Rental Units Marketplace for Owners &amp; Home-seekers) adalah prototipe antarmuka untuk mencari kos, rumah sewa, dan penginapan sementara di Aceh. Rumoh adalah bahasa Aceh untuk rumah. Prototipe ini dibuat oleh RATANA.
      </p>

      <section aria-labelledby="bisa-judul" className="mt-8">
        <h2 id="bisa-judul" className="text-2xl font-semibold">
          Yang sudah bisa dicoba
        </h2>
        <ul className="mt-3 space-y-2">
          {[
            "Pencarian dengan filter jenis, peruntukan, penanda syariah, fasilitas, harga, dan lokasi kampus.",
            "Peta unit per lantai dengan status kamar yang dihitung dari catatan okupansi, bukan flag manual.",
            "Detail unit: harga, deposit, ukuran, kamar mandi, fasilitas, dan tanggal tersedia berikutnya.",
            "Tanggal check-in dan check-out untuk penginapan.",
            "Portal pemilik: tambah properti, generate kamar massal, catat penyewa, blokir kamar, dan akhiri catatan.",
            "Form tanya, permintaan survei, laporan data, dan tautan WhatsApp ke pemilik.",
            "Halaman gampong publik yang dikelompokkan per desa.",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5 text-green"><IconCheck size={16} /></span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="belum-judul" className="mt-8">
        <h2 id="belum-judul" className="text-2xl font-semibold">
          Batasan yang perlu diketahui
        </h2>
        <ul className="mt-3 space-y-2">
          {[
            "Semua data adalah contoh yang tersimpan di peramban Anda lewat localStorage. Tidak ada database, tidak ada pengiriman data ke server.",
            "Pesan ke pemilik dan laporan data hanya tercatat di peramban ini. Tautan WhatsApp membuka aplikasi Anda dengan pesan terisi, tanpa dikirim oleh prototipe.",
            "Belum ada akun, login, verifikasi KYC, atau pembayaran. Portal pemilik terbuka untuk siapa pun di prototipe ini.",
            "Peta geografis belum ditampilkan; lokasi ditampilkan sebagai teks alamat dan gampong.",
            "Penanda syariah adalah isian pemilik yang belum diverifikasi admin, bukan fatwa atau sertifikasi.",
            "Cap Gampong adalah data contoh, belum ada verifikasi keuchik sungguhan.",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5 text-brass"><IconWarning size={16} /></span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="privasi-judul" className="mt-8 rounded-xl border border-line bg-surface p-5">
        <h2 id="privasi-judul" className="flex items-center gap-2 text-xl font-semibold">
          <IconShield size={20} /> Privasi: nama pemilik terlihat, nama penghuni tidak
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Halaman publik hanya menampilkan nama pemilik atau pengelola, identitas properti, status dan jadwal ketersediaan unit, harga, fasilitas, dan media. Nama, nomor telepon, nominal sewa, dan catatan penyewa hanya ada di portal pemilik: di prototipe ini tersimpan di peramban Anda, dan di versi produksi akan dilindungi aturan akses baris di basis data.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Status unit diturunkan dari catatan okupansi. Ketersediaan bersifat indikatif dan perlu dikonfirmasi ke pemilik sebelum survei atau pembayaran.
        </p>
      </section>

      <section aria-labelledby="rencana-judul" className="mt-8">
        <h2 id="rencana-judul" className="text-2xl font-semibold">
          Rencana setelah prototipe
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li>Basis data Postgres dengan PostGIS dan aturan akses baris untuk memisahkan data publik dan privat.</li>
          <li>Akun pemilik dan verifikasi KYC serta bukti kepemilikan.</li>
          <li>Alur Cap Gampong bersama perangkat gampong.</li>
          <li>Pemesanan penginapan dengan pembayaran QRIS dan e-wallet.</li>
          <li>Pengingat konfirmasi berkala dan laporan kesehatan listing.</li>
        </ol>
        <p className="mt-3 text-xs text-muted">
          Rencana lengkap ada di <code>docs/IMPLEMENTATION_PLAN.md</code> dan arah desain di <code>DESIGN.md</code>.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/cari" className="btn btn-primary no-underline">
          Lihat listing contoh
        </Link>
        <Link href="/pemilik" className="btn btn-outline no-underline">
          Buka portal pemilik
        </Link>
      </div>
    </div>
  );
}
