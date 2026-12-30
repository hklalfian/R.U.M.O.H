import Link from "next/link";

export function Logo({ size = "md", href = "/" }: { size?: "sm" | "md" | "lg"; href?: string | null }) {
  const wordmarkClass =
    size === "lg"
      ? "text-4xl sm:text-5xl"
      : size === "sm"
        ? "text-xl"
        : "text-2xl";
  const content = (
    <span className="inline-flex items-baseline gap-0.5 leading-none">
      <span className={`font-display font-semibold tracking-tight ${wordmarkClass}`}>
        R<span className="text-red">.</span>U<span className="text-red">.</span>M<span className="text-red">.</span>O<span className="text-red">.</span>H
      </span>
    </span>
  );
  const wrap =
    size === "lg" ? (
      <span className="inline-flex flex-col gap-2">
        {content}
        <span className="text-sm text-muted">Rental Units Marketplace for Owners &amp; Home-seekers &middot; by RATANA</span>
      </span>
    ) : (
      <span className="inline-flex flex-col">
        {content}
        <span className="text-[0.65rem] leading-tight text-muted tracking-wide">by RATANA</span>
      </span>
    );
  if (!href) return wrap;
  return (
    <Link href={href} className="inline-flex no-underline text-ink" aria-label="R.U.M.O.H, beranda">
      {wrap}
    </Link>
  );
}
