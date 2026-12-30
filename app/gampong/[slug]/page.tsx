"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { IconCheck, IconCopy, IconPin, IconSeal } from "@/components/icons";
import { PropertyCard } from "@/components/PropertyCard";
import { todayISO } from "@/lib/date";
import { buildGampongSummaries } from "@/lib/gampong";
import { useStore } from "@/lib/store";

export default function GampongDetailPage() {
  const params = useParams<{ slug: string }>();
  const { state, hydrated, loadError } = useStore();
  const today = useMemo(() => todayISO(), []);
  const summaries = useMemo(() => buildGampongSummaries(state.properties, today), [state.properties, today]);
  const summary = summaries.find((g) => g.slug === params.slug);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm text-muted">Memuat halaman gampong...</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div role="alert" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-xl font-semibold">Halaman gampong tidak bisa dimuat.</h1>
        <p className="mt-1 text-sm text-muted">{loadError}</p>
      </div>
    );
  }
  if (!summary) notFound();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="text-muted link-underline hover:text-ink">
              Beranda
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/gampong" className="text-muted link-underline hover:text-ink">
              Gampong
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {summary.name}
          </li>
        </ol>
      </nav>

      <header className="mt-4 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <IconPin size={15} /> {summary.district}, {summary.city}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{summary.name}</h1>
          <p className="mt-2 max-w-prose text-base text-muted">
            Halaman publik gampong untuk {summary.name}. Berisi rumoh kos, rumah sewa, dan penginapan yang tercatat di R.U.M.O.H beserta status kamar hari ini.
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dl className="grid grid-cols-3 gap-3">
            <div>
              <dt className="text-xs text-muted">Rumoh</dt>
              <dd className="text-2xl font-semibold tabular-nums">{summary.properties.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Unit</dt>
              <dd className="text-2xl font-semibold tabular-nums">{summary.totalUnits}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Kosong</dt>
              <dd className="text-2xl font-semibold tabular-nums text-green">{summary.availableUnits}</dd>
            </div>
          </dl>
          {summary.keuchik ? (
            <p className="mt-3 flex items-start gap-1.5 border-t border-line pt-3 text-sm text-brass">
              <IconSeal size={16} /> Keuchik {summary.keuchik} tercatat memverifikasi {summary.cappedCount} listing di gampong ini.
            </p>
          ) : (
            <p className="mt-3 border-t border-line pt-3 text-sm text-muted">Belum ada keuchik yang tercatat memverifikasi listing di gampong ini.</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={copyLink}>
              {copied === "ok" ? <IconCheck size={15} /> : <IconCopy size={15} />}
              {copied === "ok" ? "Tautan disalin" : "Salin tautan gampong"}
            </button>
            {copied === "fail" ? <span className="text-xs text-red">Peramban menolak akses papan klip. Salin dari bilah alamat.</span> : null}
          </div>
        </div>
      </header>

      <section aria-labelledby="daftar-judul" className="mt-10">
        <h2 id="daftar-judul" className="text-2xl font-semibold">
          Listing di {summary.name}
        </h2>
        <div className="mt-4 space-y-4">
          {summary.properties.map((property) => (
            <PropertyCard key={property.id} property={property} today={today} />
          ))}
        </div>
      </section>
    </div>
  );
}
