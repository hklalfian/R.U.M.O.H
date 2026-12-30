"use client";

import Link from "next/link";
import { useMemo } from "react";
import { IconPin, IconSeal } from "@/components/icons";
import { todayISO } from "@/lib/date";
import { buildGampongSummaries } from "@/lib/gampong";
import { useStore } from "@/lib/store";

export default function GampongPage() {
  const { state, hydrated, loadError } = useStore();
  const today = useMemo(() => todayISO(), []);
  const summaries = useMemo(() => buildGampongSummaries(state.properties, today), [state.properties, today]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Gampong di R.U.M.O.H</h1>
        <p className="mt-2 text-base text-muted">
          Setiap gampong punya halaman sendiri. Perangkat gampong bisa melihat listing warga, jumlah unit kosong hari ini, dan listing yang sudah dicap.
        </p>
      </header>

      {!hydrated ? (
        <p className="mt-8 text-sm text-muted">Memuat daftar gampong...</p>
      ) : loadError ? (
        <div role="alert" className="mt-8 rounded-xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">Daftar gampong tidak bisa dimuat.</h2>
          <p className="mt-1 text-sm text-muted">{loadError}</p>
        </div>
      ) : summaries.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">Belum ada gampong yang tercatat.</h2>
          <p className="mt-1 text-sm text-muted">Tambahkan gampong pada listing di portal pemilik, lalu halaman gampong muncul di sini.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summaries.map((g) => (
            <li key={g.slug}>
              <article className="flex h-full flex-col rounded-xl border border-line bg-surface p-5">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <IconPin size={14} /> {g.district}, {g.city}
                </p>
                <h2 className="mt-1 text-2xl font-semibold leading-tight">
                  <Link href={`/gampong/${g.slug}`} className="text-ink no-underline hover:underline decoration-2 underline-offset-4">
                    {g.name}
                  </Link>
                </h2>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted">Rumoh</dt>
                    <dd className="font-semibold tabular-nums">{g.properties.length}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Unit</dt>
                    <dd className="font-semibold tabular-nums">{g.totalUnits}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Kosong</dt>
                    <dd className="font-semibold tabular-nums text-green">{g.availableUnits}</dd>
                  </div>
                </dl>
                {g.keuchik ? (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-brass">
                    <IconSeal size={14} /> Keuchik {g.keuchik} &middot; {g.cappedCount} listing dicap
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-muted">Belum ada keuchik yang tercatat memverifikasi listing di gampong ini.</p>
                )}
                <div className="mt-4 pt-1">
                  <Link href={`/gampong/${g.slug}`} className="btn btn-outline btn-sm no-underline">
                    Buka halaman gampong
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
