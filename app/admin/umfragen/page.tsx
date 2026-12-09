import Link from "next/link";
import SchulFilter from "@/components/SchulFilter";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { schalterStufe, STUFE_TEXT } from "@/lib/schalter";
import { adminPflicht } from "@/lib/session";
import { NICHT_NERVEN, stellenAus } from "@/lib/umfragen";
import {
  antwortenMitText,
  AUSWERTUNG_ROLLEN,
  AUSWERTUNG_TAGE,
  schlechtesteUebungen,
  stellenAuswerten,
  tutorDaumenRunter,
  umfrageFaecher,
  type AntwortZeile,
  type AuswertungFilter,
  type AuswertungRolle,
  type AuswertungTage,
  type StelleAuswertung,
} from "@/lib/umfragen-auswertung";
import { GESICHTER, UMFRAGE_STELLEN, type UmfrageStelle } from "@/lib/umfragen-stellen";
import { datumMitZeit } from "@/lib/zeit";
import StellenSchalter from "./StellenSchalter";

export const metadata = { title: "Umfragen" };

type Parameter = { tage?: string; schule?: string; rolle?: string; fach?: string };

const prozent = (x: number) => `${Math.round(x * 100)} %`;

function wertZeichen(stelle: string, wert: number) {
  const art = stelle in UMFRAGE_STELLEN ? UMFRAGE_STELLEN[stelle as UmfrageStelle].art : "gesichter";
  if (art === "skala") return `${wert}/10`;
  if (art === "daumen") return wert === 3 ? "👍" : "👎";
  return GESICHTER.find((g) => g.wert === wert)?.zeichen ?? String(wert);
}

/** Kleiner Verlauf: ein Balken je Tag/Woche, der „schlecht“-Anteil unten rot */
function Verlauf({ reihe, schritt }: { reihe: { n: number; schlecht: number }[]; schritt: string }) {
  const max = Math.max(1, ...reihe.map((r) => r.n));
  const B = 180;
  const H = 36;
  const w = B / reihe.length;
  return (
    <svg width={B} height={H} viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Antworten je ${schritt}, älteste links`} style={{ display: "block", maxWidth: "100%" }}>
      {reihe.map((r, i) => {
        const h = (r.n / max) * (H - 2);
        const hs = (r.schlecht / max) * (H - 2);
        return (
          <g key={i}>
            <title>{`${r.n} Antworten, davon ${r.schlecht} schlecht`}</title>
            <rect x={i * w + 1} y={H - Math.max(h, 1)} width={Math.max(w - 2, 1)} height={Math.max(h, 1)} rx={1.5} fill={r.n ? "var(--accent)" : "var(--line)"} />
            {hs > 0 && <rect x={i * w + 1} y={H - hs} width={Math.max(w - 2, 1)} height={hs} rx={1.5} fill="var(--warn)" />}
          </g>
        );
      })}
    </svg>
  );
}

function StelleKarte({ s, an, schritt }: { s: StelleAuswertung; an: boolean; schritt: string }) {
  return (
    <article className="panel stapel" style={{ gap: 8 }} data-stelle={s.stelle}>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <b>{s.name}</b>
        {!an && <span className="abzeichen grau">aus</span>}
      </div>
      <div className="reihe" style={{ gap: 12, alignItems: "baseline" }}>
        <b style={{ fontSize: 28, lineHeight: 1 }} data-feld="anzahl">
          {s.anzahl}
        </b>
        <span className="leise klein">Antworten{s.mitText ? `, ${s.mitText} mit Text` : ""}</span>
      </div>
      {s.anzahl > 0 ? (
        <>
          <p className="klein" style={{ margin: 0 }} data-feld="schnitt">
            {s.art === "gesichter" && (
              <>
                🙂 {prozent(s.gut)} · 😐 {prozent(s.mittel)} · 🙁 <b>{prozent(s.schlecht)}</b>
              </>
            )}
            {s.art === "daumen" && (
              <>
                👍 <b>{prozent(s.gut)}</b> · 👎 {prozent(s.schlecht)}
              </>
            )}
            {s.art === "skala" && (
              <>
                NPS <b>{s.nps! > 0 ? `+${s.nps}` : s.nps}</b> · Schnitt {s.schnitt?.toFixed(1)} · Kritiker (0–6) {prozent(s.schlecht)}
              </>
            )}
          </p>
          {s.gruende.length > 0 && (
            <p className="leise klein" style={{ margin: 0 }}>
              {s.gruende.map((g) => `${g.text} (${g.n})`).join(" · ")}
            </p>
          )}
          <Verlauf reihe={s.verlauf} schritt={schritt} />
        </>
      ) : (
        <p className="leise klein" style={{ margin: 0 }}>
          Noch keine Antworten im Zeitraum.
        </p>
      )}
    </article>
  );
}

function AntwortListe({ zeilen, mitStelle }: { zeilen: AntwortZeile[]; mitStelle: boolean }) {
  return (
    <ul className="feedback-liste">
      {zeilen.map((z) => (
        <li key={z.id} className="feedback-eintrag" data-antwort={z.id}>
          <div className="feedback-meta">
            <span>{wertZeichen(z.stelle, z.wert)}</span>
            {mitStelle && <span>{z.name}</span>}
            {z.fach && <span>{z.fach}</span>}
            {z.rolle && <span>{z.rolle === "mitglied" ? "Schüler:in" : z.rolle === "lehrkraft" ? "Lehrkraft" : z.rolle}</span>}
            {z.chips.length > 0 && <span>{z.chips.join(", ")}</span>}
            <span>{datumMitZeit(z.erstelltAm)}</span>
            {z.feedbackId && <Link href={`/admin/feedback?status=alle&id=${z.feedbackId}`}>im Feedback-Postfach →</Link>}
          </div>
          {z.text && <p className="feedback-text">{z.text}</p>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Admin → Postfach → Umfragen: Auswertung des aktiven Feedbacks (lib/umfragen.ts, lib/umfragen-auswertung.ts).
 * Filter Zeitraum (7/30/90 Tage), Schule, Rolle, Fach. Tutor-Chats bleiben privat – nur Fach, Chips, Text, Datum.
 */
export default async function UmfragenSeite({ searchParams }: { searchParams: Promise<Parameter> }) {
  await adminPflicht();
  const p = await searchParams;
  const tage: AuswertungTage = (AUSWERTUNG_TAGE as readonly number[]).includes(Number(p.tage)) ? (Number(p.tage) as AuswertungTage) : 30;
  const rolle: AuswertungRolle | null = p.rolle && p.rolle in AUSWERTUNG_ROLLEN ? (p.rolle as AuswertungRolle) : null;
  const fach = typeof p.fach === "string" && p.fach.length > 0 && p.fach.length <= 80 ? p.fach : null;
  const schule = schulFilterLesen(p.schule);
  const f: AuswertungFilter = { tage, schule, rolle, fach };

  const [stellen, uebungen, daumen, texte, faecher, schulen, aus, hauptStufe] = await Promise.all([
    stellenAuswerten(f),
    schlechtesteUebungen(f),
    tutorDaumenRunter(f),
    antwortenMitText(f),
    umfrageFaecher(tage),
    schulenMitPersonen(),
    stellenAus(),
    schalterStufe("umfragen"),
  ]);

  const link = (aend: Parameter) => {
    const w: Parameter = { tage: String(tage), schule: p.schule, rolle: rolle ?? undefined, fach: fach ?? undefined, ...aend };
    const q = new URLSearchParams();
    if (w.tage && w.tage !== "30") q.set("tage", w.tage);
    if (w.schule) q.set("schule", w.schule);
    if (w.rolle) q.set("rolle", w.rolle);
    if (w.fach) q.set("fach", w.fach);
    const t = q.toString();
    return `/admin/umfragen${t ? `?${t}` : ""}`;
  };
  const schritt = tage <= 7 ? "Tag" : "Woche";

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>Umfragen</h2>
      <p className="leise klein">
        Kurze Fragen in der App („Wie war das?“, 👍/👎 beim Tutor, einmal Weiterempfehlen). Hauptschalter „umfragen“: <b>{STUFE_TEXT[hauptStufe]}</b> – einstellen unter{" "}
        <Link href="/admin/tester">Personen → Tester &amp; Schalter</Link>. Antworten mit Text landen zusätzlich im <Link href="/admin/feedback">Feedback-Postfach</Link>.
      </p>

      <nav className="feedback-filter" aria-label="Zeitraum">
        <span className="leise klein">Zeitraum:</span>
        {AUSWERTUNG_TAGE.map((t) => (
          <Link key={t} href={link({ tage: String(t) })} className="knopf geist klein" aria-current={t === tage ? "page" : undefined} data-tage={t}>
            {t} Tage
          </Link>
        ))}
      </nav>
      <div className="reihe" style={{ gap: 8, alignItems: "flex-start" }}>
        <SchulFilter schulen={schulen} wert={schule === null ? "" : String(schule)} />
        <nav className="feedback-filter" aria-label="Rolle">
          <span className="leise klein">Rolle:</span>
          <Link href={link({ rolle: "" })} className="knopf geist klein" aria-current={!rolle ? "page" : undefined}>
            alle
          </Link>
          {(Object.keys(AUSWERTUNG_ROLLEN) as AuswertungRolle[]).map((r) => (
            <Link key={r} href={link({ rolle: r })} className="knopf geist klein" aria-current={r === rolle ? "page" : undefined} data-rolle={r}>
              {AUSWERTUNG_ROLLEN[r]}
            </Link>
          ))}
        </nav>
      </div>
      {(faecher.length > 0 || fach) && (
        <nav className="feedback-filter" aria-label="Fach">
          <span className="leise klein">Fach:</span>
          <Link href={link({ fach: "" })} className="knopf geist klein" aria-current={!fach ? "page" : undefined}>
            alle
          </Link>
          {faecher.map((x) => (
            <Link key={x.fach} href={link({ fach: x.fach })} className="knopf geist klein" aria-current={x.fach === fach ? "page" : undefined} data-fach={x.fach}>
              {x.fach} <b>{x.n}</b>
            </Link>
          ))}
        </nav>
      )}

      <div style={{ gap: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))" }}>
        {stellen.map((s) => (
          <StelleKarte key={s.stelle} s={s} an={!aus.has(s.stelle)} schritt={schritt} />
        ))}
      </div>
      <p className="leise klein">
        Balken: Antworten je {schritt}, älteste links, rot = schlecht (🙁, 👎 bzw. 0–6 beim Weiterempfehlen). NPS = % Promotoren (9–10) − % Kritiker (0–6).
      </p>

      <h3>Übungen: wo hakt es? (nach Fach)</h3>
      {uebungen.length === 0 ? (
        <p className="leise klein">Kein Fach mit mindestens 3 Antworten und einem 🙁 im Zeitraum.</p>
      ) : (
        <div className="tabelle-wrap">
          <table>
            <thead>
              <tr>
                <th>Fach</th>
                <th>Antworten</th>
                <th>🙁</th>
                <th>Gründe</th>
              </tr>
            </thead>
            <tbody>
              {uebungen.map((u) => (
                <tr key={u.setId} data-uebung={u.setId}>
                  <td>{u.fach || "ohne Fach"}</td>
                  <td>{u.n}</td>
                  <td>
                    <b>{prozent(u.anteil)}</b>
                  </td>
                  <td className="leise klein">{u.gruende.map((g) => `${g.text} (${g.n})`).join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Tutor-Antworten mit 👎</h3>
      <p className="leise klein">Die letzten 20 – nur Fach, Gründe und Text. Die Gespräche selbst sind privat und hier nicht zu sehen.</p>
      {daumen.length === 0 ? <p className="leise klein">Keine im Zeitraum.</p> : <AntwortListe zeilen={daumen} mitStelle={false} />}

      <h3>Neueste Antworten mit Text</h3>
      {texte.length === 0 ? <p className="leise klein">Keine im Zeitraum.</p> : <AntwortListe zeilen={texte} mitStelle />}

      <h3 id="stellen">Stellen an/aus</h3>
      <p className="leise klein">
        Eine abgeschaltete Stelle fragt niemanden mehr (bei „Tutor-Antwort“ verschwinden die Daumen). Ganz aus oder nur für Tester: Hauptschalter „umfragen“ unter{" "}
        <Link href="/admin/tester">Personen → Tester &amp; Schalter</Link>.
      </p>
      <StellenSchalter
        stellen={(Object.keys(UMFRAGE_STELLEN) as UmfrageStelle[]).map((s) => ({ stelle: s, name: UMFRAGE_STELLEN[s].name, frage: UMFRAGE_STELLEN[s].frage, an: !aus.has(s) }))}
      />

      <h3>Damit es nicht nervt</h3>
      <ul className="klein leise" style={{ margin: 0 }}>
        <li>
          Höchstens {NICHT_NERVEN.proTag} Frage pro Tag und {NICHT_NERVEN.proWoche} pro Woche (alle Stellen zusammen, Tutor-Daumen zählen nicht).
        </li>
        <li>Dieselbe Stelle erst wieder nach ihrer Pause (meist 14 Tage) und nur bei einem Teil der Gelegenheiten.</li>
        <li>
          Weggeklickt → {NICHT_NERVEN.wegRuheTage} Tage Ruhe an dieser Stelle, {NICHT_NERVEN.wegHoechstens}× weggeklickt → dort für immer aus.
        </li>
        <li>Weiterempfehlen frühestens {NICHT_NERVEN.empfehlungAbTagen} Tage nach der Registrierung.</li>
        <li>Unter 14: nur Gesichter/Daumen und Chips, kein Textfeld. Nie in der Demo oder beim „Ansehen als“.</li>
        <li>Jede Person kann die Fragen unter Mein Konto → Benachrichtigungen abschalten.</li>
      </ul>
    </section>
  );
}
