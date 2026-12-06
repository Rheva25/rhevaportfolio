// Grafik kecil tanpa interaksi: sparkline dan cincin persentase.

export function Spark({ vals, w = 120, h = 30 }: { vals: number[]; w?: number; h?: number }) {
  if (vals.length < 2) return null;
  const mx = Math.max(...vals) || 1;
  const st = w / (vals.length - 1);
  const pts = vals.map((v, i) => `${(i * st).toFixed(1)},${(h - 2 - (v / mx) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg className="spark" width={w} height={h} aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--c1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Ring({ p, size = 76 }: { p: number; size?: number }) {
  const r = size / 2 - 7;
  const cf = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, p));
  return (
    <svg width={size} height={size} aria-hidden="true" style={{ flex: "none" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E6F1FF" strokeWidth="9" />
      {v > 0 ? (
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#0085FF" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${cf * v} ${cf}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      ) : null}
    </svg>
  );
}

export function Legend({ items }: { items: { name: string; color: string; hatch?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((it, i) => (
        <span key={`${i}-${it.name}`}>
          <i style={it.hatch ? { background: "repeating-linear-gradient(45deg,#FBE3D8 0 2px,var(--c3) 2px 4px)" } : { background: it.color }} />
          {it.name}
        </span>
      ))}
    </div>
  );
}
