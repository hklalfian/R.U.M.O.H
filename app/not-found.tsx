import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold text-brass">Halaman tidak ditemukan</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Rumoh atau halaman ini tidak ada di data contoh.</h1>
      <p className="mt-3 text-base text-muted">
        Mungkin tautannya salah ketik, atau listing sudah dihapus dari portal pemilik. Coba mulai dari pencarian atau daftar gampong.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/cari" className="btn btn-primary no-underline">
          Cari rumoh
        </Link>
        <Link href="/" className="btn btn-outline no-underline">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
