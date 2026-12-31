"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { PropertyCard } from "@/components/PropertyCard";
import { IconSearch } from "@/components/icons";
import { propertyCounts } from "@/lib/availability";
import { todayISO } from "@/lib/date";
import { ALL_FACILITIES, EMPTY_FILTERS, LANDMARK_OPTIONS, filterProperties, type SearchFilters } from "@/lib/filter";
import { useStore } from "@/lib/store";
import type { GenderPolicy, PropertyType } from "@/lib/types";

const TYPE_OPTIONS: { value: PropertyType | "semua"; label: string }[] = [
  { value: "semua", label: "Semua jenis" },
  { value: "kos", label: "Kos" },
  { value: "rumah", label: "Rumah sewa" },
  { value: "penginapan", label: "Penginapan" },
];

const GENDER_OPTIONS: { value: GenderPolicy | "semua"; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "putra", label: "Putra" },
  { value: "putri", label: "Putri" },
  { value: "campur", label: "Campur" },
  { value: "keluarga", label: "Keluarga" },
  { value: "unknown", label: "Belum dipastikan" },
];

function filtersFromParams(params: URLSearchParams): SearchFilters {
  const type = params.get("type");
  const gender = params.get("gender");
  const near = params.get("near");
  const maxPriceRaw = params.get("max");
  const maxPrice = maxPriceRaw && /^\d+$/.test(maxPriceRaw) ? Number(maxPriceRaw) : null;
  return {
    ...EMPTY_FILTERS,
    q: params.get("q") ?? "",
    type: TYPE_OPTIONS.some((o) => o.value === type) ? (type as PropertyType | "semua") : "semua",
    gender: GENDER_OPTIONS.some((o) => o.value === gender) ? (gender as GenderPolicy | "semua") : "semua",
    syariahOnly: params.get("syariah") === "1",
    availableNow: params.get("tersedia") === "1",
    maxPrice,
    near: LANDMARK_OPTIONS.some((o) => o.value === near) ? (near as SearchFilters["near"]) : "semua",
    facilities: (params.get("fasilitas") ?? "").split(",").filter((f) => (ALL_FACILITIES as readonly string[]).includes(f)),
  };
}

function paramsFromFilters(filters: SearchFilters): string {
  const p = new URLSearchParams();
  if (filters.q.trim()) p.set("q", filters.q.trim());
  if (filters.type !== "semua") p.set("type", filters.type);
  if (filters.gender !== "semua") p.set("gender", filters.gender);
  if (filters.near !== "semua") p.set("near", filters.near);
  if (filters.syariahOnly) p.set("syariah", "1");
  if (filters.availableNow) p.set("tersedia", "1");
  if (filters.maxPrice !== null) p.set("max", String(filters.maxPrice));
  if (filters.facilities.length > 0) p.set("fasilitas", filters.facilities.join(","));
  const s = p.toString();
  return s ? `/cari?${s}` : "/cari";
}

export default function CariPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted sm:px-6">Memuat pencarian dari tautan...</p>}>
      <SearchView />
    </Suspense>
  );
}

function SearchView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, hydrated, loadError, resetDemo } = useStore();
  const today = useMemo(() => todayISO(), []);
  const [filters, setFilters] = useState<SearchFilters>(() => filtersFromParams(searchParams));
  const [sort, setSort] = useState<"relevan" | "termurah" | "tersedia" | "terbaru">("relevan");
  const [panelOpen, setPanelOpen] = useState(false);
  const [queryDraft, setQueryDraft] = useState(filters.q);

  const apply = (next: SearchFilters) => {
    setFilters(next);
    router.replace(paramsFromFilters(next), { scroll: false });
  };

  const patch = (partial: Partial<SearchFilters>) => apply({ ...filters, ...partial });

  let results: typeof state.properties = [];
  let failed = false;
  try {
    results = filterProperties(state.properties, filters, today);
  } catch {
    failed = true;
  }

  const sorted = useMemo(() => {
    const list = [...results];
    if (sort === "termurah") {
      const priceOf = (p: (typeof list)[number]) => {
        const costs = p.units.filter((u) => u.published && u.price > 0).map((u) => u.price);
        return costs.length > 0 ? Math.min(...costs) : Number.MAX_SAFE_INTEGER;
      };
      list.sort((a, b) => priceOf(a) - priceOf(b));
    } else if (sort === "tersedia") {
      list.sort((a, b) => propertyCounts(b, today).available - propertyCounts(a, today).available);
    } else if (sort === "terbaru") {
      list.sort((a, b) => (a.confirmedAt < b.confirmedAt ? 1 : -1));
    }
    return list;
  }, [results, sort, today]);

  const activeCount =
    (filters.q.trim() ? 1 : 0) +
    (filters.type !== "semua" ? 1 : 0) +
    (filters.gender !== "semua" ? 1 : 0) +
    (filters.syariahOnly ? 1 : 0) +
    (filters.availableNow ? 1 : 0) +
    (filters.maxPrice !== null ? 1 : 0) +
    (filters.near !== "semua" ? 1 : 0) +
    filters.facilities.length;

  const submitQuery = (event: FormEvent) => {
    event.preventDefault();
    patch({ q: queryDraft });
  };

  const toggleFacility = (name: string) => {
    const has = filters.facilities.includes(name);
    patch({ facilities: has ? filters.facilities.filter((f) => f !== name) : [...filters.facilities, name] });
  };

  const filterPanel = (
    <div id="filter-panel" className={`${panelOpen ? "block" : "hidden"} lg:block`}>
      <div className="space-y-5 rounded-xl border border-line bg-surface p-4">
        <div>
          <label htmlFor="f-type" className="mb-1 block text-sm font-semibold">
            Jenis rumoh
          </label>
          <select id="f-type" className="field" value={filters.type} onChange={(e) => patch({ type: e.target.value as SearchFilters["type"] })}>
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-gender" className="mb-1 block text-sm font-semibold">
            Peruntukan
          </label>
          <select id="f-gender" className="field" value={filters.gender} onChange={(e) => patch({ gender: e.target.value as SearchFilters["gender"] })}>
            {GENDER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-near" className="mb-1 block text-sm font-semibold">
            Lokasi
          </label>
          <select id="f-near" className="field" value={filters.near} onChange={(e) => patch({ near: e.target.value as SearchFilters["near"] })}>
            {LANDMARK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-max" className="mb-1 block text-sm font-semibold">
            Harga termurah di bawah (Rp)
          </label>
          <input
            id="f-max"
            className="field"
            type="number"
            inputMode="numeric"
            min={0}
            step={50_000}
            value={filters.maxPrice ?? ""}
            onChange={(e) => {
              const v = e.target.value.trim();
              patch({ maxPrice: v === "" ? null : Math.max(0, Number(v)) });
            }}
            placeholder="Contoh: 1000000"
            aria-describedby="f-max-hint"
          />
          <p id="f-max-hint" className="mt-1 text-xs text-muted">
            Dibandingkan dengan harga unit termurah tiap listing pada satuannya masing-masing. Pilih jenis rumoh dulu agar setara.
          </p>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Penanda</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={filters.syariahOnly} onChange={(e) => patch({ syariahOnly: e.target.checked })} />
            Punya penanda syariah
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={filters.availableNow} onChange={(e) => patch({ availableNow: e.target.checked })} />
            Ada kamar kosong atau segera kosong
          </label>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Fasilitas</legend>
          <div className="grid grid-cols-1 gap-0.5">
            {ALL_FACILITIES.map((f) => (
              <label key={f} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={filters.facilities.includes(f)} onChange={() => toggleFacility(f)} />
                {f}
              </label>
            ))}
          </div>
        </fieldset>
        {activeCount > 0 ? (
          <button
            type="button"
            className="btn btn-outline w-full"
            onClick={() => {
              setQueryDraft("");
              apply(EMPTY_FILTERS);
            }}
          >
            Hapus semua filter ({activeCount})
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Cari rumoh di Aceh</h1>
        <p className="mt-2 text-base text-muted">
          Filter berdasarkan jenis, peruntukan, penanda syariah, fasilitas, dan lokasi. Status kamar dihitung untuk hari ini.
        </p>
      </header>

      <form onSubmit={submitQuery} className="mt-6 flex flex-col gap-2 sm:flex-row" role="search" aria-label="Cari rumoh">
        <label htmlFor="cari-q" className="sr-only">
          Cari nama rumoh, gampong, atau fasilitas
        </label>
        <input
          id="cari-q"
          className="field sm:flex-1"
          value={queryDraft}
          onChange={(e) => setQueryDraft(e.target.value)}
          placeholder="Nama rumoh, gampong, kampus, fasilitas"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary">
          <IconSearch size={18} /> Cari
        </button>
        <button type="button" className="btn btn-outline lg:hidden" aria-expanded={panelOpen} aria-controls="filter-panel" onClick={() => setPanelOpen((v) => !v)}>
          Filter {activeCount > 0 ? `(${activeCount})` : ""}
        </button>
      </form>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-8">
        <aside aria-label="Filter pencarian" className="min-w-0">
          {filterPanel}
        </aside>

        <section aria-label="Hasil pencarian" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted" role="status" aria-live="polite">
              {!hydrated ? "Memuat data..." : failed || loadError ? "Gagal membaca data" : `${sorted.length} listing cocok`}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-sm font-medium">
                Urutkan
              </label>
              <select id="sort" className="field !min-h-11 w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option value="relevan">Paling relevan</option>
                <option value="termurah">Harga termurah</option>
                <option value="tersedia">Kamar kosong terbanyak</option>
                <option value="terbaru">Terakhir dikonfirmasi</option>
              </select>
            </div>
          </div>

          {!hydrated ? (
            <div className="space-y-3" aria-label="Memuat daftar listing">
              <p className="text-sm text-muted">Memuat data dari database...</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-40 animate-pulse rounded-xl border border-line bg-surface" />
              ))}
            </div>
          ) : failed || loadError ? (
            <div role="alert" className="rounded-xl border border-line bg-surface p-6">
              <h2 className="text-lg font-semibold">Data listing tidak bisa dimuat.</h2>
              <p className="mt-1 text-sm text-muted">{loadError ?? "Terjadi kesalahan saat membaca data."} Coba muat ulang halaman, atau kembalikan ke data awal.</p>
              <button type="button" className="btn btn-green mt-4" onClick={resetDemo}>
                Kembalikan data awal
              </button>
            </div>
          ) : sorted.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Belum ada listing yang cocok dengan filter ini.</h2>
              <p className="mt-1 text-sm text-muted">
                Coba longgarkan harga, hapus satu fasilitas, atau pilih lokasi Semua lokasi. Saat ini ada {state.properties.length} listing di database.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-green"
                  onClick={() => {
                    setQueryDraft("");
                    apply(EMPTY_FILTERS);
                  }}
                >
                  Hapus semua filter
                </button>
                <Link href="/" className="btn btn-outline no-underline">
                  Kembali ke beranda
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {sorted.map((property) => (
                <PropertyCard key={property.id} property={property} today={today} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
