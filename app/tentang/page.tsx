import Link from "next/link";
import { IconCheck, IconSeal, IconShield, IconWarning } from "@/components/icons";

export const metadata = {
  title: "Tentang R.U.M.O.H",
};

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tentang R.U.M.O.H</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        R.U.M.O.H (Rental Units Marketplace for Owners &amp; Home-seekers) adalah layanan untuk mencari kos, rumah sewa, dan penginapan sementara di Aceh. Rumoh adalah bahasa Aceh untuk rumah. Dibuat oleh RATANA.
      </p>

      <section aria-labelledby="bisa-judul" className="mt-8">
        <h2 id="bisa-judul" className="text-2xl font-semibold">
          Yang sudah bisa dicoba
        </h2>
        <ul className="mt-3 space-y-2">
          {[
            "Pencarian dengan filter jenis, peruntukan, penanda syariah, fasilitas, harga, dan lokasi kampus Unimal (Reuleut dan Bukit Indah).",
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
            "Data properti, unit, dan okupansi tersimpan di database Neon lewat server Vercel. Portal pemilik mengambil data lengkap; halaman publik tidak menerima nama atau nomor telepon penyewa dari server.",
            "Pesan ke pemilik dan laporan data tersimpan di database dan tampil di portal pemilik. Tautan WhatsApp membuka aplikasi Anda dengan pesan terisi, tanpa dikirim oleh R.U.M.O.H.",
            "Belum ada akun, login, verifikasi KYC, atau pembayaran. Portal pemilik terbuka untuk siapa pun yang mengetahui alamatnya.",
            "Peta skematik di beranda menampilkan titik listing dari koordinat publik dan tidak memakai skala jalan; belum ada peta interaktif per listing.",
            "Penanda syariah adalah isian pemilik yang belum diverifikasi admin, bukan fatwa atau sertifikasi.",
            "Daftar hunian di sekitar Kampus Unimal Reuleut dan Bukit Indah berasal dari riset sumber publik (Google Maps, iklan, artikel, grup Facebook) per 31 Desember 2026. Pemilik belum mengonfirmasi ketersediaan atau harga terbaru; status kamar ditandai belum dikonfirmasi.",
            "Cap Gampong belum ada verifikasi keuchik sungguhan untuk listing hasil riset ini.",
            "Enam klip video di beranda (termasuk latar udara pada babak peta) adalah ilustrasi buatan AI, bukan foto rumah, kamar, atau lokasi listing sebenarnya. Titik dan angka pada peta berasal dari koordinat dan data listing, bukan dari gambar AI.",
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
          Halaman publik hanya menampilkan nama pemilik atau pengelola, identitas properti, status dan jadwal ketersediaan unit, harga, fasilitas, dan media. Nama, nomor telepon, nominal sewa, dan catatan penyewa hanya dikirim ke portal pemilik, bukan ke halaman publik.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Status unit diturunkan dari catatan okupansi. Ketersediaan bersifat indikatif dan perlu dikonfirmasi ke pemilik sebelum survei atau pembayaran.
        </p>
      </section>

      <section aria-labelledby="rencana-judul" className="mt-8">
        <h2 id="rencana-judul" className="text-2xl font-semibold">
          Rencana berikutnya
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li>Akun pemilik, aturan akses baris, dan verifikasi KYC serta bukti kepemilikan.</li>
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
          Lihat listing
        </Link>
        <Link href="/pemilik" className="btn btn-outline no-underline">
          Buka portal pemilik
        </Link>
      </div>
    </div>
  );
}
