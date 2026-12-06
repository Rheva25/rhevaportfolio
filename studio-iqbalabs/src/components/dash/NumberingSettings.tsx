"use client";
import { useRef, useState } from "react";
import type { SeqEntry } from "@/lib/types";
import { NUM_KINDS, TOKENS, renderNumber, seriesOf, usesSeq, type Numbering, type NumKind, type Reset } from "@/lib/numfmt";
import { saveNumberingAction, setCounterNextAction, voidNumberAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export interface CounterInfo {
  series: string;
  label: string;
  period: string;
  reset: Reset;
  last: number;
  next: number;
}

const RESET_LABEL: Record<Reset, string> = { tahun: "Tiap tahun", bulan: "Tiap bulan", tidak: "Nggak pernah" };
const KIND_LABEL = Object.fromEntries(NUM_KINDS.map((x) => [x.k, x.label])) as Record<NumKind, string>;
// Nomor yang harus unik per dokumen: tanpa {NO} semua nomornya jadi sama.
const MUST_SEQ: NumKind[] = ["proposal", "invoice", "kuitansi", "custom"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function periodText(p: string) {
  if (p === "semua") return "tanpa reset";
  const [y, m] = p.split("-");
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : `tahun ${y}`;
}

export default function NumberingSettings({ initial, counters, register }: { initial: Numbering; counters: CounterInfo[]; register: SeqEntry[] }) {
  return (
    <div className="nb">
      <Formats initial={initial} counters={counters} />
      <Counters counters={counters} />
      <Register register={register} />
    </div>
  );
}

function Formats({ initial, counters }: { initial: Numbering; counters: CounterInfo[] }) {
  const [n, setN] = useState<Numbering>(initial);
  const last = useRef<{ kind: NumKind; el: HTMLInputElement } | null>(null);
  const r = useRun();
  const set = (kind: NumKind, patch: Partial<Numbering["kinds"][NumKind]>) => setN((x) => ({ ...x, kinds: { ...x.kinds, [kind]: { ...x.kinds[kind], ...patch } } }));
  const nextOf = (kind: NumKind) => counters.find((c) => c.series === seriesOf(n, kind).series)?.next ?? 1;
  const insert = (tok: string) => {
    const t = last.current;
    if (!t) return;
    const { el, kind } = t;
    const a = el.selectionStart ?? el.value.length;
    const b = el.selectionEnd ?? a;
    set(kind, { format: el.value.slice(0, a) + tok + el.value.slice(b) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + tok.length, a + tok.length);
    });
  };
  const dirty = JSON.stringify(n) !== JSON.stringify(initial);
  return (
    <section className="t">
      <h2>Format nomor</h2>
      <p className="sm mut">
        Susun formatnya pakai kode di bawah. Nomor yang udah terbit nggak ikut berubah, yang berubah cuma nomor berikutnya. Klik kode buat menyisipkannya ke kolom format yang terakhir kamu klik.
      </p>
      <div className="nb-tokens" role="group" aria-label="Kode format">
        {TOKENS.map((t) => (
          <button type="button" key={t.t} onClick={() => insert(t.t)} title={t.d}>
            <code>{t.t}</code> <span>{t.d}</span>
          </button>
        ))}
      </div>

      <label className="chk nb-shared">
        <input type="checkbox" checked={n.shared} onChange={(e) => setN({ ...n, shared: e.target.checked })} />
        <span>
          <b>Satu nomor urut untuk semua surat keluar</b>
          <small>Kayak buku agenda surat: proposal, invoice, kuitansi, BAST, dan lainnya berbagi satu urutan {"{NO}"}.</small>
        </span>
      </label>
      {n.shared ? (
        <label className="fld nb-inline">
          Nomor urut bersama mulai dari 1 lagi
          <select className="cell" value={n.sharedReset} onChange={(e) => setN({ ...n, sharedReset: e.target.value as Reset })}>
            {(Object.keys(RESET_LABEL) as Reset[]).map((x) => (
              <option key={x} value={x}>
                {RESET_LABEL[x]}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="tw">
        <table className="nb-table">
          <thead>
            <tr>
              <th>Dokumen</th>
              <th>Kode</th>
              <th>Format</th>
              <th>Digit</th>
              <th>Mulai dari 1 lagi</th>
              <th>Nomor berikutnya</th>
            </tr>
          </thead>
          <tbody>
            {NUM_KINDS.map(({ k, label, when }) => {
              const c = n.kinds[k];
              const seq = usesSeq(c.format);
              const sample = renderNumber(c, { n: seq ? nextOf(k) : undefined, project: "IQ-2026-004", ke: 1, client: "S1C" });
              const warn = MUST_SEQ.includes(k) && !seq;
              return (
                <tr key={k}>
                  <td>
                    <b>{label}</b>
                    <small>{when}</small>
                  </td>
                  <td>
                    <input className="cell nb-code" aria-label={`Kode ${label}`} value={c.code} onChange={(e) => set(k, { code: e.target.value })} />
                  </td>
                  <td>
                    <input
                      className="cell nb-fmt"
                      aria-label={`Format ${label}`}
                      value={c.format}
                      onFocus={(e) => (last.current = { kind: k, el: e.currentTarget })}
                      onChange={(e) => set(k, { format: e.target.value })}
                      spellCheck={false}
                    />
                    {warn ? <small className="nb-warn">Tanpa {"{NO}"} semua {label.toLowerCase()} dapat nomor yang sama.</small> : null}
                  </td>
                  <td>
                    <select className="cell" aria-label={`Digit nomor urut ${label}`} value={c.digits} onChange={(e) => set(k, { digits: Number(e.target.value) })} disabled={!seq}>
                      {[1, 2, 3, 4, 5, 6].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {n.shared ? (
                      <span className="sm mut">Ikut nomor bersama</span>
                    ) : (
                      <select className="cell" aria-label={`Reset nomor urut ${label}`} value={c.reset} onChange={(e) => set(k, { reset: e.target.value as Reset })} disabled={!seq}>
                        {(Object.keys(RESET_LABEL) as Reset[]).map((x) => (
                          <option key={x} value={x}>
                            {RESET_LABEL[x]}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td>
                    <code className="nb-prev">{sample || "(kosong)"}</code>
                    {!seq ? <small>Tanpa nomor urut</small> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="xs mut">Contoh di kolom terakhir memakai project IQ-2026-004, termin 1, dan client SMAN 1 Cikeusal (S1C).</p>
      <div className="acts">
        <button type="button" className="btn" disabled={r.pending || !dirty} onClick={() => r.run(() => saveNumberingAction(n))}>
          {r.pending ? "Menyimpan..." : "Simpan format"}
        </button>
        {dirty ? (
          <button type="button" className="btn sec" onClick={() => setN(initial)} disabled={r.pending}>
            Batalkan perubahan
          </button>
        ) : null}
        <Msg m={r.msg} />
      </div>
    </section>
  );
}

function Counters({ counters }: { counters: CounterInfo[] }) {
  return (
    <section className="t">
      <h2>Nomor urut</h2>
      <p className="sm mut">
        Diambil dari buku nomor, bukan dari data project, jadi nomor yang udah keluar nggak bakal kepakai lagi walaupun project-nya dihapus. Kalau kamu punya catatan nomor di luar sistem, atur nomor berikutnya di sini biar nyambung.
      </p>
      {counters.length ? (
        <ul className="nb-counters">
          {counters.map((c) => (
            // Kunci ikut nomor berikutnya, supaya isian kembali ke angka terbaru setelah disimpan.
            <CounterRow key={`${c.series}|${c.period}|${c.next}`} c={c} />
          ))}
        </ul>
      ) : (
        <p className="sm mut">Belum ada format yang memakai {"{NO}"}.</p>
      )}
    </section>
  );
}

function CounterRow({ c }: { c: CounterInfo }) {
  const [next, setNext] = useState(String(c.next));
  const [asking, setAsking] = useState(false);
  const r = useRun();
  const v = Math.round(Number(next));
  const valid = v >= 1 && v <= 999999;
  const lower = valid && v <= c.last;
  const apply = () => r.run(() => setCounterNextAction(c.series, c.period, v), () => setAsking(false));
  return (
    <li>
      <div>
        <b>{c.label}</b>
        <small>
          {periodText(c.period)} · terakhir dipakai {c.last || "belum ada"} · {RESET_LABEL[c.reset].toLowerCase()} mulai dari 1 lagi
        </small>
      </div>
      <label className="nb-next">
        <span>Nomor berikutnya</span>
        <input className="cell" type="number" min={1} max={999999} value={next} onChange={(e) => (setNext(e.target.value), setAsking(false))} />
      </label>
      <button type="button" className="btn sec sm" disabled={!valid || v === c.next || r.pending} onClick={() => (lower ? setAsking(true) : apply())}>
        {r.pending ? "Menyimpan..." : "Atur"}
      </button>
      {asking ? (
        <div className="confirm nb-confirm" role="alert">
          <span>
            Nomor {v} sampai {c.last} udah pernah keluar. Kalau dilanjut, nomor itu dihapus dari buku nomor dan bisa terbit lagi. Lakukan ini cuma kalau nomor itu nggak pernah dipakai beneran (misalnya data uji).
          </span>
          <span className="acts">
            <button type="button" className="btn danger sm" onClick={apply} disabled={r.pending}>
              Ya, mulai dari {v}
            </button>
            <button type="button" className="btn sec sm" onClick={() => setAsking(false)} disabled={r.pending}>
              Batal
            </button>
          </span>
        </div>
      ) : null}
      <Msg m={r.msg} />
    </li>
  );
}

function Register({ register }: { register: SeqEntry[] }) {
  const rows = register.filter((e) => e.kind !== "penanda");
  return (
    <section className="t">
      <h2>
        Buku nomor <span>{rows.length} nomor terakhir</span>
      </h2>
      <p className="sm mut">Semua nomor urut yang pernah terbit. Nomor yang batal tandai aja, jangan dipakai lagi, biar urutannya tetap bisa dijelaskan.</p>
      {rows.length ? (
        <div className="tw">
          <table className="nb-reg">
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Dokumen</th>
                <th>Untuk</th>
                <th>Terbit</th>
                <th aria-label="Aksi" />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <RegRow key={`${e.series}|${e.period}|${e.n}`} e={e} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="sm mut">Belum ada nomor yang terbit lewat buku nomor. Nomor pertama tercatat waktu proposal, invoice, atau kuitansi berikutnya dibuat.</p>
      )}
    </section>
  );
}

function RegRow({ e }: { e: SeqEntry }) {
  const r = useRun();
  const when = new Date(e.at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  return (
    <tr className={e.voided ? "void" : undefined}>
      <td>
        <code>{e.number}</code>
        {e.voided ? <span className="pill p-bad">Batal</span> : null}
      </td>
      <td>{KIND_LABEL[e.kind as NumKind] ?? e.kind}</td>
      <td>{e.title ?? "-"}</td>
      <td>{when}</td>
      <td className="r">
        <button type="button" className="lnk" disabled={r.pending} onClick={() => r.run(() => voidNumberAction(e.series, e.period, e.n, !e.voided))}>
          {e.voided ? "Hapus tanda batal" : "Tandai batal"}
        </button>
        <Msg m={r.msg} />
      </td>
    </tr>
  );
}
