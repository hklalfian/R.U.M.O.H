const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toISO(parseISO(value)) === value;
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

export function addMonths(iso: string, months: number): string {
  const d = parseISO(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return toISO(d);
}

/** (a - b) in whole days, computed in UTC so DST never shifts the result. */
export function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86_400_000);
}

export function formatDate(iso: string): string {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatRupiah(amount: number): string {
  return "Rp " + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Price 0 means the source did not publish a price. */
export function formatPrice(price: number, period: "month" | "year" | "night"): string {
  if (price <= 0) return "Harga belum dicantumkan";
  return `${formatRupiah(price)} ${formatPeriod(period)}`;
}

export function formatPeriod(period: "month" | "year" | "night"): string {
  return period === "month" ? "per bulan" : period === "year" ? "per tahun" : "per malam";
}

export function freshnessLabel(confirmedAt: string, today: string): { text: string; stale: boolean } {
  const days = diffDays(today, confirmedAt);
  if (days <= 0) return { text: "Dikonfirmasi hari ini", stale: false };
  if (days === 1) return { text: "Dikonfirmasi kemarin", stale: false };
  return { text: `Dikonfirmasi ${days} hari lalu`, stale: days > 14 };
}
