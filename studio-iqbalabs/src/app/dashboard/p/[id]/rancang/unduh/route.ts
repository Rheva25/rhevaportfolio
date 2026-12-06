import { isFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { zipFiles } from "@/lib/rancang/files";

// Unduhan berkas Ruang rancang: semua dalam satu zip, atau satu berkas lewat ?f=<nama>. Hanya Rheva.
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isFounder())) return new Response("Harus masuk dulu", { status: 401, headers: NO_STORE });
  const { id } = await params;
  const [p, d] = await Promise.all([getStore().getProject(id), getStore().getDesign(id)]);
  const list = d?.files?.list;
  if (!p || !list?.length) return new Response("Belum ada berkas", { status: 404, headers: NO_STORE });
  const f = new URL(req.url).searchParams.get("f");
  if (f) {
    const one = list.find((x) => x.name === f);
    if (!one) return new Response("Berkas tidak ada", { status: 404, headers: NO_STORE });
    const type = one.name.endsWith(".rules") ? "text/plain" : "text/markdown";
    return new Response(one.content, { headers: { ...NO_STORE, "Content-Type": `${type}; charset=utf-8`, "Content-Disposition": `attachment; filename="${one.name}"` } });
  }
  const label = (p.number || p.id).replace(/[^A-Za-z0-9._-]+/g, "-");
  const zip = zipFiles(list);
  return new Response(zip.buffer as ArrayBuffer, { headers: { ...NO_STORE, "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="rancang-${label}.zip"` } });
}
