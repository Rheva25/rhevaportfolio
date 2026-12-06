import { getStore } from "@/lib/store";
import { toPublic } from "@/lib/public";
import { liveHash, NO_STORE } from "@/lib/live";

// Dipanggil halaman client tiap beberapa detik (lihat LiveRefresh) untuk tahu apakah ada yang berubah.
// Isinya hanya sidik data halaman, bukan datanya.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = getStore();
  const p = await store.getProjectByToken(token);
  if (!p) return Response.json({ v: null }, { status: 404, headers: NO_STORE });
  const s = await store.getSettings();
  return Response.json({ v: liveHash(toPublic(p, s)) }, { headers: NO_STORE });
}
