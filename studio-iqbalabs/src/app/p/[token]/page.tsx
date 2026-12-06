import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { toPublic } from "@/lib/public";
import { appUrl } from "@/lib/url";
import ClientView from "@/components/client/ClientView";
import LiveRefresh from "@/components/LiveRefresh";
import { liveHash } from "@/lib/live";
import "../../landing.css";
import "../../client.css";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const metadata: Metadata = {
  title: "Halaman project",
  robots: { index: false, follow: false },
};

export default async function ClientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = getStore();
  const p = await store.getProjectByToken(token);
  if (!p) notFound();
  const s = await store.getSettings();
  const base = await appUrl();
  const pub = toPublic(p, s);
  return (
    <>
      <ClientView p={pub} url={`${base}/p/${p.token}`} />
      {/* Halaman ikut berubah sendiri saat Rheva mengubah sesuatu dari dashboard. */}
      <LiveRefresh src={`/p/${p.token}/live`} v={liveHash(pub)} />
    </>
  );
}
