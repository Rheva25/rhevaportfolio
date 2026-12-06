import { isFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { NO_STORE } from "@/lib/live";

// Dipanggil dashboard tiap beberapa detik (lihat LiveRefresh). Setiap aksi client dan hasil AI pembantu
// dicatat di aktivitas, jadi aktivitas terbaru cukup jadi penanda ada yang berubah.
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isFounder())) return Response.json({ v: null }, { status: 401, headers: NO_STORE });
  const [a] = await getStore().listActivity(1);
  return Response.json({ v: a ? `${a.id}.${a.at}` : "" }, { headers: NO_STORE });
}
