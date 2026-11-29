"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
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
    <div className="min-h-screen bg-[var(--theme-bg-light)]">
      <div className="site-topbar">
        <div className="desk-shell flex flex-wrap items-center justify-between gap-2 !py-2.5 !pb-2.5">
          <a href="https://gurunanakhospital.co.ke/" target="_blank" rel="noreferrer">
            <span className="accent">●</span> Pangani, Muranga Road
          </a>
          <div className="flex flex-wrap gap-4">
            <a href="tel:+254709157000">
              <span className="accent">●</span> 0709 157 000 / 0722 023 884
            </a>
          </div>
        </div>
      </div>

      <div className="site-navbar">
        <div className="desk-shell flex flex-wrap items-center justify-between gap-3 !py-3 !pb-3">
          <BrandMark href="/dashboard" size="sm" />
          <nav className="flex flex-wrap items-center gap-1.5">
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
        </div>
      </div>

      <div className="desk-shell !pt-5">
        <main>{children}</main>
      </div>
    </div>
  );
}
