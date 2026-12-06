import Link from "next/link";
import { getStore } from "@/lib/store";
import { PROVIDER_NAME, aiConfigured, modelName, provider } from "@/lib/llm";
import { emailConfigured } from "@/lib/email";
import { when, dateShort } from "@/lib/format";
import AiToggles from "@/components/dash/AiToggles";
import AgentSwitch from "@/components/dash/AgentSwitch";
import { AGENTS } from "@/lib/agentMeta";
import { agentOn } from "@/lib/agentOn";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Staf AI" };

export default async function StafAi({ searchParams }: { searchParams: Promise<{ who?: string }> }) {
  await requireFounder();
  const { who = "semua" } = await searchParams;
  const store = getStore();
  const [s, activity, outbox] = await Promise.all([store.getSettings(), store.listActivity(300), store.listOutbox(100)]);
  const log = activity.filter((a) => who === "semua" || a.actor === who);
  const count = (id: string) => activity.filter((a) => a.agent === id && new Date(a.at).getTime() >= Date.now() - 30 * 86400000).length;
  return (
    <>
      <div className="hd">
        <div>
          <h1>Staf AI</h1>
          <p>AI boleh bekerja sendiri untuk urusan administrasi. Semua urusan uang, harga, dan proposal selalu menunggu kamu.</p>
        </div>
      </div>
      <div className="bn">
        <h2 className="s12 grp">Tujuh AI pembantu</h2>
        {AGENTS.filter((r) => !r.group).map((r) => (
          <div className="t s3 agents aix-cardx" key={r.id}>
            <ul>
              <li>
                <i className="ic">{r.code}</i>
                <div className="tx">
                  <b>{r.name}</b>
                  <small>{r.job}</small>
                </div>
              </li>
            </ul>
            <span className="sub">{r.where}</span>
            <span className="sub">
              <b>{count(r.id)}</b> kali bekerja dalam 30 hari
            </span>
            <AgentSwitch id={r.id} on={agentOn(s, r.id)} name={r.name} />
          </div>
        ))}

        <h2 className="s12 grp">
          Ruang rancang <span>{aiConfigured("rancang") ? `${PROVIDER_NAME[provider("rancang")!]}, model ${modelName("rancang")}` : "Key AI untuk Ruang rancang belum cocok"}</span>
        </h2>
        <p className="s12 sm mut grp-note">
          PM ngobrol sama kamu sampai ide matang, lalu lima anggota unit menyusun AGENTS.md dan prompt per tahap. Modelnya bisa diatur terpisah lewat AI_PROVIDER_RANCANG, ANTHROPIC_MODEL_RANCANG, atau GEMINI_MODEL_RANCANG.
        </p>
        {AGENTS.filter((r) => r.group === "rancang").map((r) => (
          <div className="t s3 agents aix-cardx" key={r.id}>
            <ul>
              <li>
                <i className="ic">{r.code}</i>
                <div className="tx">
                  <b>{r.name}</b>
                  <small>{r.job}</small>
                </div>
              </li>
            </ul>
            <span className="sub">{r.where}</span>
            <span className="sub">
              <b>{count(r.id)}</b> kali bekerja dalam 30 hari
            </span>
            <AgentSwitch id={r.id} on={agentOn(s, r.id)} name={r.name} />
          </div>
        ))}

        <div className="t s5">
          <h2>Yang boleh dikerjakan AI sendiri</h2>
          <AiToggles ai={s.ai} />
          <div className="must">
            <b>Selalu menunggu kamu</b>
            <p className="sm">Menentukan harga, mengirim proposal, mengirim tagihan, mencatat pembayaran, dan mengirim harga perubahan.</p>
          </div>
        </div>
        <div className="t s7">
          <h2>Sambungan</h2>
          <ul className="plist">
            <li>
              <span>
                {provider() ? PROVIDER_NAME[provider()!] : "AI"}<small>{aiConfigured() ? `Model ${modelName()}` : "GEMINI_API_KEY atau ANTHROPIC_API_KEY belum diatur. Analisis memakai contoh dari kata kunci."}</small>
              </span>
              <span className={`pill ${aiConfigured() ? "p-ok" : "p-warn"}`}>{aiConfigured() ? "Tersambung" : "Belum"}</span>
            </li>
            <li>
              <span>
                Email (Resend)<small>{emailConfigured() ? `Dikirim dari ${process.env.EMAIL_FROM}` : "RESEND_API_KEY atau EMAIL_FROM belum diatur. Email hanya disimpan di kotak keluar di bawah."}</small>
              </span>
              <span className={`pill ${emailConfigured() ? "p-ok" : "p-warn"}`}>{emailConfigured() ? "Tersambung" : "Mode lokal"}</span>
            </li>
            <li>
              <span>
                Database<small>{store.mode === "mysql" ? (process.env.DB_API_URL ? "MySQL lewat jembatan PHP (studio-db.php)" : "MySQL, tersambung langsung") : store.mode === "firestore" ? `Firestore, project ${process.env.FIREBASE_PROJECT_ID}` : "File lokal .data/studio.json. Untuk Vercel, isi DB_API_URL dan DB_API_KEY."}</small>
              </span>
              <span className={`pill ${store.mode !== "lokal" ? "p-ok" : "p-warn"}`}>{store.mode === "mysql" ? "MySQL" : store.mode === "firestore" ? "Firestore" : "Lokal"}</span>
            </li>
          </ul>
        </div>

        <div className="t s7 feed">
          <h2>
            Log kerja
            <span className="seg mini">
              {[
                ["semua", "Semua"],
                ["ai", "AI"],
                ["rheva", "Kamu"],
                ["client", "Client"],
              ].map(([k, l]) => (
                <Link key={k} href={`/dashboard/staf-ai?who=${k}`} aria-current={who === k ? "page" : undefined}>
                  {l}
                </Link>
              ))}
            </span>
          </h2>
          <ul>
            {log.slice(0, 60).map((a) => (
              <li key={a.id}>
                <time>{when(a.at)}</time>
                <div>
                  <span className={`who ${a.actor === "ai" ? "ai" : a.actor === "rheva" ? "you" : ""}`}>{a.actor === "ai" ? "AI" : a.actor === "rheva" ? "Kamu" : a.actor === "client" ? "Client" : "Sistem"}</span>{" "}
                  {a.projectId ? <Link href={`/dashboard/p/${a.projectId}`}>{a.text}</Link> : a.text}
                  {a.hold ? <span className="hold">{a.hold}</span> : null}
                </div>
              </li>
            ))}
            {!log.length ? <li className="mut">Belum ada aktivitas.</li> : null}
          </ul>
        </div>
        <div className="t s5">
          <h2>
            Kotak keluar <span>{outbox.length} email</span>
          </h2>
          <ul className="outbox">
            {outbox.slice(0, 40).map((e) => (
              <li key={e.id}>
                <details>
                  <summary>
                    <span>
                      <b>{e.subject}</b>
                      <small>
                        ke {e.to || "(kosong)"} · {dateShort(e.at)} {when(e.at)}
                      </small>
                    </span>
                    <span className={`pill ${e.status === "terkirim" ? "p-ok" : e.status === "gagal" ? "p-bad" : ""}`}>{e.status === "lokal" ? "Belum dikirim" : e.status === "terkirim" ? "Terkirim" : "Gagal"}</span>
                  </summary>
                  <pre>{e.text}</pre>
                  {e.error ? <p className="xs neg">{e.error}</p> : null}
                </details>
              </li>
            ))}
            {!outbox.length ? <li className="mut">Belum ada email.</li> : null}
          </ul>
        </div>
      </div>
    </>
  );
}
