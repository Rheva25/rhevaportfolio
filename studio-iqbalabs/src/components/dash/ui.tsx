"use client";
import { useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/app/actions/founder";

export function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = <T,>(fn: () => Promise<Result<T>>, onOk?: (data: T | undefined) => void) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      if (r.ok) {
        if (r.message) setMsg({ ok: true, text: r.message });
        onOk?.(r.data);
      } else setMsg({ ok: false, text: r.error });
    });
  return { pending, msg, setMsg, run };
}

export function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return (
    <p className={`msg ${m.ok ? "good" : "bad"}`} role={m.ok ? "status" : "alert"}>
      {m.text}
    </p>
  );
}

/** Tombol yang menjalankan server action. Kalau `confirm` diisi, minta konfirmasi dulu. */
export function ActionButton({
  action,
  children,
  className = "btn",
  confirm,
  confirmLabel = "Ya, lanjutkan",
  disabled,
}: {
  action: () => Promise<Result<unknown>>;
  children: ReactNode;
  className?: string;
  confirm?: string;
  confirmLabel?: string;
  disabled?: boolean;
}) {
  const { pending, msg, run } = useRun();
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <span className="confirm inline">
        <span>{confirm}</span>
        <span className="acts">
          <button
            type="button"
            className="btn sm"
            disabled={pending}
            onClick={() =>
              run(action, () => {
                setAsking(false);
              })
            }
          >
            {pending ? "Memproses..." : confirmLabel}
          </button>
          <button type="button" className="btn sec sm" onClick={() => setAsking(false)} disabled={pending}>
            Batal
          </button>
        </span>
        <Msg m={msg} />
      </span>
    );
  return (
    <span className="abw">
      <button type="button" className={className} disabled={pending || disabled} onClick={() => (confirm ? setAsking(true) : run(action))}>
        {pending ? "Memproses..." : children}
      </button>
      <Msg m={msg} />
    </span>
  );
}
