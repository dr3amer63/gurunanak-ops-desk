"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";
import { useOps } from "@/lib/store";

const links = [
  { href: "/dashboard", key: "navHome" as const },
  { href: "/bookings", key: "navBookings" as const },
  { href: "/camps", key: "navCamps" as const },
  { href: "/results", key: "navResults" as const },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { lang, setLang, resetDemo } = useOps();

  return (
    <div className="desk-shell">
      <header className="mb-8 animate-rise">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="brand-font text-4xl md:text-5xl tracking-tight text-[var(--teal-deep)]">
              {t(lang, "brand")}
              <span className="ml-2 text-2xl md:text-3xl font-normal text-[var(--muted)]">
                {t(lang, "product")}
              </span>
            </p>
            <p className="mt-1 max-w-xl text-[var(--muted)]">{t(lang, "tagline")}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setLang(lang === "en" ? "sw" : "en")}
            >
              {t(lang, "langToggle")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={resetDemo}>
              Reset demo
            </button>
          </div>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`btn ${active ? "btn-primary" : "btn-ghost"}`}
              >
                {t(lang, l.key)}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="animate-rise-delay">{children}</main>
    </div>
  );
}
