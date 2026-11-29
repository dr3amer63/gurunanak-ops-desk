"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOpsDb } from "@/lib/db/client";

const links = [
  { href: "/dashboard", label: "Desk" },
  { href: "/agent", label: "Agent" },
  { href: "/work", label: "Floor" },
  { href: "/journey", label: "Line" },
  { href: "/brief", label: "Brief" },
  { href: "/db", label: "DB" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { lang, setLang, resetDemo } = useOpsDb();

  return (
    <div className="desk-shell">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="brand-font text-3xl text-[var(--teal-deep)]">
          Guru Nanak
        </Link>
        <nav className="flex flex-wrap gap-1.5">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`btn ${pathname === l.href ? "btn-primary" : "btn-ghost"}`}
            >
              {l.label}
            </Link>
          ))}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setLang(lang === "en" ? "sw" : "en")}
          >
            {lang === "en" ? "SW" : "EN"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void resetDemo()}>
            Reset
          </button>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
