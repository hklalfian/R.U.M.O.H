import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    default: "R.U.M.O.H by RATANA | Rumoh kosong kelihatan sampai nomor kamar",
    template: "%s | R.U.M.O.H",
  },
  description:
    "R.U.M.O.H (Rental Units Marketplace for Owners & Home-seekers) by RATANA. Cari kos, rumah sewa, dan penginapan di Aceh dengan peta unit per lantai: kamar mana kosong, kamar mana terisi.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh antialiased">
        <StoreProvider>
          <a href="#isi" className="sr-only-focusable fixed left-3 top-3 z-50 rounded-md bg-ink px-3 py-2 text-sm font-semibold text-surface">
            Lewati ke isi halaman
          </a>
          <Header />
          <main id="isi">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
