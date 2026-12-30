"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { IconClose, IconMenu } from "./icons";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/cari", label: "Cari Rumoh" },
  { href: "/gampong", label: "Gampong" },
  { href: "/tentang", label: "Tentang" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo size="sm" />
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`min-h-11 rounded-md px-3 py-2 text-sm font-medium no-underline transition-colors ${
                  active
                    ? "bg-green-tint text-green underline decoration-2 underline-offset-4"
                    : "text-ink hover:bg-green-tint"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden md:block">
          <Link href="/pemilik" className="btn btn-green btn-sm">
            Portal Pemilik
          </Link>
        </div>
        <button
          type="button"
          className="btn btn-outline min-h-11 gap-2 px-3 md:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <IconClose size={18} /> : <IconMenu size={18} />}
          <span>Menu</span>
        </button>
      </div>
      {open ? (
        <nav id="menu-mobile" aria-label="Navigasi utama ponsel" className="border-t border-line bg-surface px-4 pb-4 pt-2 md:hidden">
          <ul className="flex flex-col">
            {LINKS.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-md px-3 text-base no-underline ${
                      active ? "bg-green-tint font-semibold text-green" : "text-ink"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li className="mt-2 border-t border-line pt-3">
              <Link href="/pemilik" className="btn btn-green w-full no-underline">
                Masuk Portal Pemilik
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
