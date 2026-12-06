"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Menjaga halaman tetap baru tanpa dimuat ulang. Tiap beberapa detik bertanya ke `src` apakah sidik datanya berubah;
 * kalau berubah, data halaman diambil ulang lewat router.refresh(). Isian form, posisi scroll, dan bagian yang
 * sedang dibuka tetap seperti semula.
 * Hemat: berhenti saat tab tidak dilihat, langsung bertanya lagi saat tab dibuka, dan makin jarang kalau lama sepi.
 */
export default function LiveRefresh({ src, v }: { src: string; v: string }) {
  const router = useRouter();
  const last = useRef(v);

  // Setelah halaman diperbarui (oleh kita atau oleh aksi di halaman itu sendiri), sidik terbarunya ikut disimpan.
  useEffect(() => {
    last.current = v;
  }, [v]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let quietSince = Date.now();
    let busy = false;
    let alive = true;

    // 4 detik selama ada kegiatan, 12 detik setelah 2 menit sepi, 30 detik setelah 10 menit sepi.
    const delay = () => {
      const quiet = Date.now() - quietSince;
      return quiet > 600_000 ? 30_000 : quiet > 120_000 ? 12_000 : 4_000;
    };
    const schedule = () => {
      clearTimeout(timer);
      if (alive && document.visibilityState === "visible") timer = setTimeout(check, delay());
    };
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const r = await fetch(src, { cache: "no-store" });
        if (r.ok) {
          const { v: now } = (await r.json()) as { v: string | null };
          if (now && now !== last.current) {
            last.current = now;
            quietSince = Date.now();
            router.refresh();
          }
        }
      } catch {
        // Koneksi putus sebentar: coba lagi di putaran berikutnya.
      } finally {
        busy = false;
        schedule();
      }
    };
    const wake = () => {
      if (document.visibilityState === "visible") {
        quietSince = Date.now();
        check();
      } else clearTimeout(timer);
    };

    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    schedule();
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [src, router]);

  return null;
}
