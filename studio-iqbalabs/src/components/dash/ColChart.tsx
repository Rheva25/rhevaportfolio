"use client";
import { useEffect, useRef, useState } from "react";

export interface Series {
  name: string;
  color: string;
  data: number[];
  hatch?: boolean;
  colors?: string[]; // warna per batang (opsional)
}

type Unit = "jt" | "jam";

function fmtAxis(v: number, unit: Unit) {
  if (unit === "jt") return `${Math.round(v / 1_000_000)} jt`;
  return `${Math.round(v)} j`;
}
function fmtTip(v: number, unit: Unit) {
  if (unit === "jt") return "Rp " + (v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt";
  return `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })} jam`;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 8 ? 8 : 10;
  return m * p;
}

export default function ColChart({
  labels,
  series,
  unit,
  target,
  targetLabel,
  height = 240,
  label,
  stacked,
}: {
  labels: string[];
  series: Series[];
  unit: Unit;
  target?: number;
  targetLabel?: string;
  height?: number;
  label: string;
  stacked?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  const [tip, setTip] = useState<{ x: number; y: number; i: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, el.clientWidth)));
    ro.observe(el);
    setW(Math.max(280, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const H = height;
  const m = { l: 44, r: 8, t: 14, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const n = labels.length;
  const gap = iw / n;
  const bw = Math.min(36, gap * 0.58);
  const totals = labels.map((_, i) => series.reduce((a, s) => a + (s.data[i] || 0), 0));
  // Label sumbu x: tampilkan tiap k label supaya tidak bertumpuk di layar sempit.
  const labelW = Math.max(...labels.map((l) => l.length * 6.4 + 10));
  const every = Math.max(1, Math.ceil(labelW / gap));
  const peak = Math.max(...(stacked ? totals : series.flatMap((s) => s.data)), target ?? 0, 0);
  const max = niceMax(peak * 1.08);
  const y = (v: number) => m.t + ih - (v / max) * ih;
  const ticks = 4;

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setTip(null)}>
      <svg width={W} height={H} role="img" aria-label={label}>
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#FBE3D8" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--c3)" strokeWidth="2.5" />
          </pattern>
        </defs>
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const v = (max / ticks) * i;
          const yy = y(v);
          return (
            <g key={i}>
              <line className="gl" x1={m.l} x2={W - m.r} y1={yy} y2={yy} />
              <text x={m.l - 8} y={yy + 4} textAnchor="end">
                {fmtAxis(v, unit)}
              </text>
            </g>
          );
        })}
        {labels.map((l, i) => {
          const cx = m.l + gap * i + gap / 2;
          let acc = 0;
          const marks = series.map((s, si) => {
            const v = s.data[i] || 0;
            if (!v) return null;
            const y0 = y(acc);
            const y1 = y(acc + v);
            const h = Math.max(1, y0 - y1 - (stacked && acc > 0 ? 2 : 0));
            const isTop = Math.abs(acc + v - totals[i]) < 1e-6 || !stacked;
            const r = isTop ? Math.min(4, bw / 2, h) : 0;
            const x = cx - bw / 2;
            const yy = y1;
            const d = r
              ? `M${x},${yy + h} L${x},${yy + r} Q${x},${yy} ${x + r},${yy} L${x + bw - r},${yy} Q${x + bw},${yy} ${x + bw},${yy + r} L${x + bw},${yy + h} Z`
              : `M${x},${yy} h${bw} v${h} h${-bw} Z`;
            acc += stacked ? v : 0;
            const fill = s.hatch ? "url(#hatch)" : s.colors?.[i] ?? s.color;
            return <path key={si} className={`mk${tip?.i === i ? " hov" : ""}`} d={d} fill={fill} />;
          });
          const showLabel = i % every === 0;
          return (
            <g key={i}>
              {marks}
              <rect
                className="hit"
                x={cx - gap / 2}
                y={m.t}
                width={gap}
                height={ih}
                onMouseMove={(e) => setTip({ x: e.clientX, y: e.clientY, i })}
                onClick={(e) => setTip({ x: e.clientX, y: e.clientY, i })}
              />
              {showLabel ? (
                <text x={cx} y={H - 8} textAnchor="middle">
                  {l}
                </text>
              ) : null}
            </g>
          );
        })}
        {target != null && target > 0 ? (
          <g>
            <line x1={m.l} x2={W - m.r} y1={y(target)} y2={y(target)} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x={m.l + 6} y={y(target) - 6} textAnchor="start" className="tgt">
              {targetLabel}
            </text>
          </g>
        ) : null}
        <line className="ax" x1={m.l} x2={W - m.r} y1={m.t + ih} y2={m.t + ih} />
      </svg>
      {tip ? (
        <div className="tip show" style={{ left: Math.min(tip.x + 14, (typeof window !== "undefined" ? window.innerWidth : 9999) - 250), top: tip.y + 14 }}>
          <b>{labels[tip.i]}</b>
          {series.filter((s) => s.data[tip.i]).length ? (
            series
              .filter((s) => s.data[tip.i])
              .map((s) => (
                <div key={s.name}>
                  {s.name}: <b>{fmtTip(s.data[tip.i], unit)}</b>
                </div>
              ))
          ) : (
            <div>Belum ada</div>
          )}
        </div>
      ) : null}
    </div>
  );
}
