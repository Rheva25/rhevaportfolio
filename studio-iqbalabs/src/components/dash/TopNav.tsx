"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/actions/founder";

const NAV: { href: string; label: string; short?: string; count?: "dec" | "req" }[] = [
  { href: "/dashboard", label: "Dashboard kerja", short: "Kerja", count: "dec" },
  { href: "/dashboard/analitik", label: "Analitik" },
  { href: "/dashboard/request", label: "Request", count: "req" },
  { href: "/dashboard/project", label: "Project" },
  { href: "/dashboard/keuangan", label: "Keuangan" },
  { href: "/dashboard/client", label: "Client" },
  { href: "/dashboard/staf-ai", label: "Staf AI" },
  { href: "/dashboard/pengaturan", label: "Pengaturan" },
];

export default function TopNav({ counts }: { counts: { dec: number; req: number } }) {
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const active = (href: string) => (href === "/dashboard" ? path === "/dashboard" : path.startsWith(href));
  return (
    <header className="top">
      <Link href="/dashboard" aria-label="Dashboard">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="Iqbalabs" src="/logo.png" width={106} height={34} />
      </Link>
      <nav className="pl" aria-label="Menu utama">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="nv" aria-current={active(n.href) ? "page" : undefined}>
            {n.short ? (
              <>
                <span className="lf">{n.label}</span>
                <span className="sf">{n.short}</span>
              </>
            ) : (
              n.label
            )}
            {n.count && counts[n.count] ? <span className="cnt">{counts[n.count]}</span> : null}
          </Link>
        ))}
      </nav>
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) router.push(`/dashboard/cari?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <label htmlFor="navq" style={{ display: "contents" }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </label>
        <input id="navq" placeholder="Cari client atau project" aria-label="Cari client atau project" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <div className="ava" aria-label="Tim">
        <i title="Analis kebutuhan (AI)">AN</i>
        <i title="Penyusun proposal (AI)">PR</i>
        <i title="Admin client (AI)">AD</i>
        <form action={logout}>
          <button className="r" title="Rheva. Klik untuk keluar" aria-label="Keluar">
            R
          </button>
        </form>
      </div>
    </header>
  );
}
