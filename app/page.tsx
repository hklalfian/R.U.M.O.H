"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { DirectoryDataBadge, FreshnessBadge, VerifiedSeal } from "@/components/Badges";
import { ScrollStory } from "@/components/ScrollStory";
import { IconBed, IconDoor, IconKey, IconPin, IconSearch, IconSeal, IconShield } from "@/components/icons";
import { StatusLegend, UnitMap } from "@/components/UnitMap";
import { propertyCounts } from "@/lib/availability";
import { formatDate, todayISO } from "@/lib/date";
import { buildGampongSummaries, propertyPriceLine } from "@/lib/gampong";
import { useStore } from "@/lib/store";

export default function HomePage() {
  const router = useRouter();
  const { state, hydrated } = useStore();
  const today = useMemo(() => todayISO(), []);
  const [q, setQ] = useState("");

  const featured = state.properties[0];
  const counts = featured ? propertyCounts(featured, today) : null;
  const totalUnits = state.properties.reduce((sum, p) => sum + p.units.filter((u) => u.published).length, 0);
  const totalAvailable = state.properties.reduce((sum, p) => sum + propertyCounts(p, today).available, 0);
  const gampongs = buildGampongSummaries(state.properties, today);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed.length > 0 ? `/cari?q=${encodeURIComponent(trimmed)}` : "/cari");
  };

  return (
    <>
      <ScrollStory />

      <section id="jelajah" aria-labelledby="jelajah-judul" className="mx-auto max-w-6xl scroll-mt-4 px-4 pb-8 pt-10 sm:px-6 sm:pb-12 sm:pt-12">
        <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div>
            <h2 id="jelajah-judul" className="text-2xl font-semibold sm:text-3xl">
              Cari langsung ke kamarnya
            </h2>
            <p className="mt-3 max-w-lg text-base leading-relaxed text-muted">
              R.U.M.O.H menampilkan isi bangunan: lantai, nomor kamar, dan status tiap unit untuk kos, rumah sewa, dan penginapan di Aceh. Nama pemilik terlihat, nama penghuni tidak.
            </p>

            <form onSubmit={submit} className="mt-5 flex flex-col gap-2 sm:flex-row" role="search" aria-label="Cari rumoh">
              <label htmlFor="home-q" className="sr-only">
                Cari nama rumoh, gampong, atau kampus
              </label>
              <input
                id="home-q"
                className="field sm:flex-1"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari: Reuleut, Bukit Indah, Blang Pulo"
                autoComplete="off"
              />
              <button type="submit" className="btn btn-primary">
                <IconSearch size={18} /> Cari rumoh
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/cari?near=reuleut" className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink no-underline hover:border-ink">
                Dekat Kampus Reuleut
              </Link>
              <Link href="/cari?near=bukitindah" className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink no-underline hover:border-ink">
                Dekat Bukit Indah
              </Link>
              <Link href="/cari?near=kruenggeukueh" className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink no-underline hover:border-ink">
                Krueng Geukueh
              </Link>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 sm:max-w-md">
              <div>
                <dt className="text-xs text-muted">Listing terdata</dt>
                <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{hydrated ? state.properties.length : "…"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Unit tercatat</dt>
                <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{hydrated ? totalUnits : "…"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Tersedia hari ini</dt>
                <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-green">{hydrated ? totalAvailable : "…"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Gampong tercakup</dt>
                <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{hydrated ? gampongs.length : "…"}</dd>
              </div>
            </dl>
          </div>

          {featured ? (
            <div className="min-w-0">
              <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-brass">Listing terbaru</p>
                    <h2 className="mt-0.5 text-xl font-semibold">{featured.name}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <IconPin size={15} /> {featured.gampong}, {featured.city}
                    </p>
                  </div>
                  <span className="rounded border border-brass-line bg-paper px-2 py-0.5 text-xs font-semibold text-brass">
                    {counts ? `${counts.available} dari ${counts.total} kamar tersedia` : ""}
                  </span>
                </div>
                <UnitMap property={featured} day={today} variant="mini" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    <VerifiedSeal verified={featured.ownerVerified} />
                    {featured.listingKind === "directory" ? (
                      <DirectoryDataBadge date={formatDate(featured.confirmedAt)} />
                    ) : (
                      <FreshnessBadge confirmedAt={featured.confirmedAt} today={today} />
                    )}
                  </div>
                  <Link href={`/rumoh/${featured.slug}`} className="btn btn-green btn-sm no-underline">
                    Buka peta kamar lengkap
                  </Link>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">
                Tersimpan di database. Mulai {propertyPriceLine(featured)}.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="border-y border-line bg-surface" aria-labelledby="cara-judul">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:gap-12">
            <div>
              <h2 id="cara-judul" className="text-2xl font-semibold sm:text-3xl">
                Satu bangunan, satu peta yang jujur
              </h2>
              <p className="mt-3 max-w-prose text-base leading-relaxed text-muted">
                Pencari melihat bangunan sebagai satu kesatuan: tiap lantai punya grid kamar bernomor, dan tiap kamar membawa status serta tanggal tersedia berikutnya. Status dihitung dari catatan okupansi pemilik, jadi kamar yang baru disewakan berubah merah tanpa dipilih manual.
              </p>
              <p className="mt-3 max-w-prose text-base leading-relaxed text-muted">
                Yang ditampilkan hanya yang dibutuhkan untuk memutuskan: nomor kamar, status, harga, fasilitas, dan siapa pemiliknya. Nama, nomor telepon, dan nomor KTP penghuni tetap di portal pemilik.
              </p>
              <div className="mt-5">
                <StatusLegend property={featured} day={today} />
              </div>
            </div>
            <ul className="space-y-4">
              <li className="flex gap-3">
                <span className="mt-0.5 text-green"><IconDoor size={22} /></span>
                <div>
                  <h3 className="font-sans text-base font-semibold">Peta per lantai</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">Semua unit terlihat dalam satu tampak depan. Klik kamar untuk detail dan pilihan bertanya.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 text-green"><IconKey size={22} /></span>
                <div>
                  <h3 className="font-sans text-base font-semibold">Kosong berikutnya</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">Kamar yang sedang terisi menampilkan tanggal kapan mulai bisa ditempati, supaya pencari tidak perlu menelepon dulu.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 text-green"><IconSeal size={22} /></span>
                <div>
                  <h3 className="font-sans text-base font-semibold">Cap Gampong</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">Perangkat gampong memverifikasi listing warga. Listing yang lewat verifikasi keuchik membawa cap nama gampong dan tanggal verifikasi.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 text-green"><IconShield size={22} /></span>
                <div>
                  <h3 className="font-sans text-base font-semibold">Penanda syariah</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">Kos putra, kos putri, pemisahan akses, dan aturan tamu ditampilkan apa adanya dari data pemilik, bukan klaim skor.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="pilihan-judul" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="pilihan-judul" className="text-2xl font-semibold sm:text-3xl">
              Tiga jenis rumoh, satu cara baca
            </h2>
            <p className="mt-2 max-w-xl text-base text-muted">Kos, rumah sewa, dan penginapan memakai peta unit yang sama. Bedanya di satuan harga dan tanggal.</p>
          </div>
          <Link href="/cari" className="btn btn-outline no-underline">
            Lihat semua listing
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { type: "kos" as const, icon: <IconDoor size={20} />, title: "Kos", body: "Per kamar, bulanan. Status kamar dan tanggal kosong berikutnya.", href: "/cari?type=kos" },
            { type: "rumah" as const, icon: <IconBed size={20} />, title: "Rumah sewa", body: "Per unit rumah, bulanan atau tahunan. Nomor unit A, B, C, D.", href: "/cari?type=rumah" },
            { type: "penginapan" as const, icon: <IconKey size={20} />, title: "Penginapan", body: "Per malam. Pilih tanggal check-in dan check-out untuk melihat kamar yang bebas.", href: "/cari?type=penginapan" },
          ].map((item) => {
            const n = state.properties.filter((p) => p.type === item.type).length;
            return (
              <Link key={item.type} href={item.href} className="group rounded-xl border border-line bg-surface p-5 no-underline text-ink transition-colors hover:border-ink">
                <span className="text-green">{item.icon}</span>
                <h3 className="mt-3 text-xl font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
                <p className="mt-4 text-xs font-semibold text-brass">{n} listing</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="on-dark bg-green text-surface" aria-labelledby="pemilik-judul">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[1fr_1fr] md:gap-12">
          <div>
            <h2 id="pemilik-judul" className="text-2xl font-semibold sm:text-3xl">
              Pemilik mencatat sekali, peta publik ikut hidup
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-green-tint">
              Portal pemilik adalah buku kos digital: catat penyewa, blokir kamar untuk perbaikan, tandai pesanan. Status publik dihitung dari catatan itu, bukan dari menu terpisah.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/pemilik" className="btn btn-primary no-underline">
                Masuk portal pemilik
              </Link>
              <Link href="/tentang" className="btn btn-outline no-underline">
                Baca batasan data
              </Link>
            </div>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-green-tint">
            <li className="border-t border-surface/25 pt-3">
              <span className="font-semibold text-surface">Buat bangunan, generate kamar massal.</span> Tulis lantai dan jumlah kamar per lantai, nomor kamar dibuat otomatis.
            </li>
            <li className="border-t border-surface/25 pt-3">
              <span className="font-semibold text-surface">Bagikan brosur ketersediaan.</span> Satu tautan publik berisi peta kamar, siap dikirim ke WhatsApp atau Instagram.
            </li>
            <li className="border-t border-surface/25 pt-3">
              <span className="font-semibold text-surface">Konfirmasi berkala.</span> Listing menampilkan kapan terakhir dikonfirmasi; lewat 14 hari, label berubah menjadi perlu dikonfirmasi.
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="gampong-judul" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="gampong-judul" className="text-2xl font-semibold sm:text-3xl">
              Gampong punya halaman sendiri
            </h2>
            <p className="mt-2 max-w-xl text-base text-muted">Daftar listing per gampong, berguna untuk perangkat desa dan pencari yang baru pindah ke Aceh.</p>
          </div>
          <Link href="/gampong" className="btn btn-outline no-underline">
            Semua gampong
          </Link>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {gampongs.slice(0, 4).map((g) => (
            <li key={g.slug}>
              <Link href={`/gampong/${g.slug}`} className="block h-full rounded-xl border border-line bg-surface p-4 no-underline text-ink transition-colors hover:border-ink">
                <h3 className="font-display text-xl font-semibold">{g.name}</h3>
                <p className="mt-1 text-xs text-muted">{g.city}</p>
                <p className="mt-3 text-sm font-semibold text-green">{g.properties.length} rumoh tercatat</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
