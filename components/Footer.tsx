import Link from "next/link";
import { IconHome, IconMessage, IconSeal, IconShield } from "./icons";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-green text-surface on-dark">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-semibold leading-none">
            R<span className="text-brass-line">.</span>U<span className="text-brass-line">.</span>M
            <span className="text-brass-line">.</span>O<span className="text-brass-line">.</span>H
          </p>
          <p className="mt-3 max-w-xs text-sm text-green-tint">
            Rental Units Marketplace for Owners &amp; Home-seekers. Rumoh adalah bahasa Aceh untuk rumah.
          </p>
          <p className="mt-2 text-xs text-green-tint">by RATANA</p>
        </div>
        <nav aria-label="Tautan produk">
          <h2 className="font-sans text-sm font-semibold text-surface">Jelajahi</h2>
          <ul className="mt-3 space-y-1 text-sm">
            <li>
              <Link href="/cari" className="inline-flex min-h-11 items-center gap-2 text-green-tint no-underline hover:text-surface link-underline">
                <IconHome size={16} /> Cari rumoh
              </Link>
            </li>
            <li>
              <Link href="/gampong" className="inline-flex min-h-11 items-center gap-2 text-green-tint no-underline hover:text-surface link-underline">
                <IconSeal size={16} /> Gampong
              </Link>
            </li>
            <li>
              <Link href="/pemilik" className="inline-flex min-h-11 items-center gap-2 text-green-tint no-underline hover:text-surface link-underline">
                <IconMessage size={16} /> Portal pemilik
              </Link>
            </li>
            <li>
              <Link href="/tentang" className="inline-flex min-h-11 items-center gap-2 text-green-tint no-underline hover:text-surface link-underline">
                <IconShield size={16} /> Tentang dan privasi
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="font-sans text-sm font-semibold text-surface">Catatan prototipe</h2>
          <p className="mt-3 text-sm text-green-tint">
            Semua data di sini adalah data contoh yang tersimpan di peramban Anda. Belum ada database, akun, atau pembayaran sungguhan.
          </p>
        </div>
      </div>
    </footer>
  );
}
