import { qrSvgData } from "@/lib/qr";
import type { TteInfo } from "@/lib/tte";

export function Round({ day, text = "LUNAS" }: { day?: string; text?: string }) {
  return (
    <svg className="stamp round" viewBox="0 0 120 120" aria-label={text}>
      <defs>
        <path id="sc" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="700" letterSpacing="2.4" fill="currentColor">
        <textPath href="#sc">IQBALABS.ID · IQBALABS.ID · IQBALABS.ID ·</textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="17" fontWeight="800" letterSpacing="1" fill="currentColor">{text}</text>
      <text x="60" y="73" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="currentColor">{day ?? ""}</text>
    </svg>
  );
}

export function Sign({ who, title, name, note, tte, lang = "id" }: { who: string; title?: string; name: string; note?: string; tte?: TteInfo; lang?: "id" | "en" }) {
  const qr = tte ? qrSvgData(tte.url) : null;
  return (
    <div className={`sg${tte ? " has-tte" : ""}`}>
      <small>{who}</small>
      {title ? <small>{title}</small> : null}
      {tte && qr ? (
        <div className="tte-box">
          <svg className="tte-qr" width={64} height={64} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" aria-label={`QR TTE ${tte.code}`}>
            <rect width={qr.size} height={qr.size} fill="#fff" />
            <path d={qr.path} fill="#0E1726" />
          </svg>
          <div className="tte-meta">
            <span className="tte-lbl">{lang === "en" ? "Digitally signed" : "Ditandatangani elektronik"}</span>
            {tte.date ? <span className="tte-dt">{tte.date}</span> : null}
            <a className="tte-code" href={tte.url} target="_blank" rel="noopener">
              {lang === "en" ? "Verify TTE" : "Validasi TTE"}
            </a>
          </div>
        </div>
      ) : (
        <div className="line" />
      )}
      <b>{name || "..............................."}</b>
      {note ? <small>{note}</small> : null}
    </div>
  );
}
