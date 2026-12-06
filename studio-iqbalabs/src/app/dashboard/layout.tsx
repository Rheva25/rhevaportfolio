import type { Metadata } from "next";
import { requireFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { decisions } from "@/lib/flow";
import TopNav from "@/components/dash/TopNav";
import LiveRefresh from "@/components/LiveRefresh";
import "../dash.css";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  await requireFounder();
  const store = getStore();
  const [projects, s, [last]] = await Promise.all([store.listProjects(), store.getSettings(), store.listActivity(1)]);
  const dec = decisions(projects, s).length;
  const req = projects.filter((p) => ["masuk", "review", "revisi"].includes(p.stage)).length;
  return (
    <div className="ds">
      <div className="shell">
        <TopNav counts={{ dec, req }} />
        <main>{children}</main>
      </div>
      {/* Balasan client dan hasil AI pembantu muncul tanpa perlu memuat ulang halaman. */}
      <LiveRefresh src="/dashboard/live" v={last ? `${last.id}.${last.at}` : ""} />
    </div>
  );
}
