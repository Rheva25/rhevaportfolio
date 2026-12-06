"use client";
import { useState } from "react";
import type { Settings } from "@/lib/types";
import { saveAiAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

const ITEMS: { k: Exclude<keyof Settings["ai"], "notes" | "agents" | "runs">; label: string; hint: string }[] = [
  { k: "autoAnalyze", label: "Menganalisis request yang baru masuk", hint: "Jam kerja, risiko, dan pertanyaan langsung siap saat kamu membuka request." },
  { k: "autoAck", label: "Mengirim email konfirmasi ke client", hint: "Berisi link halaman project, terkirim beberapa detik setelah form diisi." },
  { k: "autoEstimateChanges", label: "Menghitung permintaan perubahan", hint: "Estimasi jam tambahan. Harganya tetap kamu cek sebelum dikirim." },
  { k: "draftUpdates", label: "Menulis draf kabar saat tahap selesai", hint: "Draf muncul di kotak teks, kamu yang memutuskan dikirim atau tidak." },
];

export default function AiToggles({ ai }: { ai: Settings["ai"] }) {
  const [v, setV] = useState(ai);
  const { pending, msg, run } = useRun();
  return (
    <div className="tg">
      {ITEMS.map((it) => (
        <label key={it.k} className="tgl">
          <input
            type="checkbox"
            role="switch"
            checked={v[it.k]}
            disabled={pending}
            onChange={(e) => {
              const next = { ...v, [it.k]: e.target.checked };
              setV(next);
              run(() => saveAiAction(next));
            }}
          />
          <span>
            <b>{it.label}</b>
            <small>{it.hint}</small>
          </span>
        </label>
      ))}
      <Msg m={msg?.ok ? null : msg} />
    </div>
  );
}
