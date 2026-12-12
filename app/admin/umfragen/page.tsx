import type { Metadata } from "next";
import Link from "next/link";
import SchulFilter from "@/components/SchulFilter";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { schalterStufe } from "@/lib/schalter";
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
import { stelleText } from "@/components/umfrage/texte";
import type { Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import StellenSchalter from "./StellenSchalter";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Parameter = { tage?: string; schule?: string; rolle?: string; fach?: string };

const prozent = (x: number) => `${Math.round(x * 100)} %`;

function wertZeichen(stelle: string, wert: number) {
  const art = stelle in UMFRAGE_STELLEN ? UMFRAGE_STELLEN[stelle as UmfrageStelle].art : "gesichter";
  if (art === "skala") return `${wert}/10`;
  if (art === "daumen") return wert === 3 ? "👍" : "👎";
  return GESICHTER.find((g) => g.wert === wert)?.zeichen ?? String(wert);
}

/** Kleiner Verlauf: ein Balken je Tag/Woche, der „schlecht“-Anteil unten rot */
function Verlauf({ reihe, schritt, sprache }: { reihe: { n: number; schlecht: number }[]; schritt: string; sprache: Sprache }) {
  const t = TEXTE[sprache];
  const max = Math.max(1, ...reihe.map((r) => r.n));
  const B = 180;
  const H = 36;
  const w = B / reihe.length;
  return (
    <svg width={B} height={H} viewBox={`0 0 ${B} ${H}`} role="img" aria-label={t.verlaufLabel(schritt)} style={{ display: "block", maxWidth: "100%" }}>
      {reihe.map((r, i) => {
        const h = (r.n / max) * (H - 2);
        const hs = (r.schlecht / max) * (H - 2);
        return (
          <g key={i}>
            <title>{t.verlaufBalken(r.n, r.schlecht)}</title>
            <rect x={i * w + 1} y={H - Math.max(h, 1)} width={Math.max(w - 2, 1)} height={Math.max(h, 1)} rx={1.5} fill={r.n ? "var(--accent)" : "var(--line)"} />
            {hs > 0 && <rect x={i * w + 1} y={H - hs} width={Math.max(w - 2, 1)} height={hs} rx={1.5} fill="var(--warn)" />}
          </g>
        );
      })}
    </svg>
  );
}

function StelleKarte({ s, an, schritt, sprache }: { s: StelleAuswertung; an: boolean; schritt: string; sprache: Sprache }) {
  const t = TEXTE[sprache];
  return (
    <article className="panel stapel" style={{ gap: 8 }} data-stelle={s.stelle}>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <b>{t.stelleNamen[s.stelle] ?? s.name}</b>
        {!an && <span className="abzeichen grau">{t.aus}</span>}
      </div>
      <div className="reihe" style={{ gap: 12, alignItems: "baseline" }}>
        <b style={{ fontSize: 28, lineHeight: 1 }} data-feld="anzahl">
          {s.anzahl}
        </b>
        <span className="leise klein">{t.antworten(s.mitText)}</span>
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
                NPS <b>{s.nps! > 0 ? `+${s.nps}` : s.nps}</b> · {t.schnitt} {s.schnitt?.toFixed(1)} · {t.kritiker} {prozent(s.schlecht)}
              </>
            )}
          </p>
          {s.gruende.length > 0 && (
            <p className="leise klein" style={{ margin: 0 }}>
              {s.gruende.map((g) => `${g.text} (${g.n})`).join(" · ")}
            </p>
          )}
          <Verlauf reihe={s.verlauf} schritt={schritt} sprache={sprache} />
        </>
      ) : (
        <p className="leise klein" style={{ margin: 0 }}>
          {t.nochKeine}
        </p>
      )}
    </article>
  );
}

function AntwortListe({ zeilen, mitStelle, sprache }: { zeilen: AntwortZeile[]; mitStelle: boolean; sprache: Sprache }) {
  const t = TEXTE[sprache];
  return (
    <ul className="feedback-liste">
      {zeilen.map((z) => (
        <li key={z.id} className="feedback-eintrag" data-antwort={z.id}>
          <div className="feedback-meta">
            <span>{wertZeichen(z.stelle, z.wert)}</span>
            {mitStelle && <span>{t.stelleNamen[z.stelle] ?? z.name}</span>}
            {z.fach && <span>{z.fach}</span>}
            {z.rolle && <span>{z.rolle === "mitglied" ? t.schueler : z.rolle === "lehrkraft" ? t.lehrkraft : z.rolle}</span>}
            {z.chips.length > 0 && <span>{z.chips.join(", ")}</span>}
            <span>{datumMitZeit(z.erstelltAm)}</span>
            {z.feedbackId && <Link href={`/admin/feedback?status=alle&id=${z.feedbackId}`}>{t.imFeedback}</Link>}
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
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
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
    const qs = q.toString();
    return `/admin/umfragen${qs ? `?${qs}` : ""}`;
  };
  const schritt = tage <= 7 ? t.tag : t.woche;

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>{t.titel}</h2>
      <p className="leise klein">
        {t.hinweisVor} <b>{t.stufen[hauptStufe]}</b>
        {t.hinweisEinstellen}{" "}
        <Link href="/admin/tester">{t.testerLink}</Link>
        {t.hinweisPostfach} <Link href="/admin/feedback">{t.feedbackPostfach}</Link>.
      </p>

      <nav className="feedback-filter" aria-label={t.zeitraum}>
        <span className="leise klein">{t.zeitraum}:</span>
        {AUSWERTUNG_TAGE.map((n) => (
          <Link key={n} href={link({ tage: String(n) })} className="knopf geist klein" aria-current={n === tage ? "page" : undefined} data-tage={n}>
            {t.tage(n)}
          </Link>
        ))}
      </nav>
      <div className="reihe" style={{ gap: 8, alignItems: "flex-start" }}>
        <SchulFilter schulen={schulen} wert={schule === null ? "" : String(schule)} />
        <nav className="feedback-filter" aria-label={t.rolle}>
          <span className="leise klein">{t.rolle}:</span>
          <Link href={link({ rolle: "" })} className="knopf geist klein" aria-current={!rolle ? "page" : undefined}>
            {t.alle}
          </Link>
          {(Object.keys(AUSWERTUNG_ROLLEN) as AuswertungRolle[]).map((r) => (
            <Link key={r} href={link({ rolle: r })} className="knopf geist klein" aria-current={r === rolle ? "page" : undefined} data-rolle={r}>
              {t.rollen[r]}
            </Link>
          ))}
        </nav>
      </div>
      {(faecher.length > 0 || fach) && (
        <nav className="feedback-filter" aria-label={t.fach}>
          <span className="leise klein">{t.fach}:</span>
          <Link href={link({ fach: "" })} className="knopf geist klein" aria-current={!fach ? "page" : undefined}>
            {t.alle}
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
          <StelleKarte key={s.stelle} s={s} an={!aus.has(s.stelle)} schritt={schritt} sprache={sprache} />
        ))}
      </div>
      <p className="leise klein">{t.balkenHinweis(schritt)}</p>

      <h3>{t.uebungenTitel}</h3>
      {uebungen.length === 0 ? (
        <p className="leise klein">{t.uebungenLeer}</p>
      ) : (
        <div className="tabelle-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.fach}</th>
                <th>{t.spalteAntworten}</th>
                <th>🙁</th>
                <th>{t.spalteGruende}</th>
              </tr>
            </thead>
            <tbody>
              {uebungen.map((u) => (
                <tr key={u.setId} data-uebung={u.setId}>
                  <td>{u.fach || t.ohneFach}</td>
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

      <h3>{t.tutorTitel}</h3>
      <p className="leise klein">{t.tutorHinweis}</p>
      {daumen.length === 0 ? <p className="leise klein">{t.keineImZeitraum}</p> : <AntwortListe zeilen={daumen} mitStelle={false} sprache={sprache} />}

      <h3>{t.neuesteTitel}</h3>
      {texte.length === 0 ? <p className="leise klein">{t.keineImZeitraum}</p> : <AntwortListe zeilen={texte} mitStelle sprache={sprache} />}

      <h3 id="stellen">{t.stellenTitel}</h3>
      <p className="leise klein">
        {t.stellenHinweis} <Link href="/admin/tester">{t.testerLink}</Link>.
      </p>
      <StellenSchalter
        stellen={(Object.keys(UMFRAGE_STELLEN) as UmfrageStelle[]).map((s) => ({ stelle: s, name: t.stelleNamen[s] ?? UMFRAGE_STELLEN[s].name, frage: stelleText(s, sprache).frage, an: !aus.has(s) }))}
      />

      <h3>{t.nervenTitel}</h3>
      <ul className="klein leise" style={{ margin: 0 }}>
        <li>{t.nervenTag(NICHT_NERVEN.proTag, NICHT_NERVEN.proWoche)}</li>
        <li>{t.nervenPause}</li>
        <li>{t.nervenWeg(NICHT_NERVEN.wegRuheTage, NICHT_NERVEN.wegHoechstens)}</li>
        <li>{t.nervenEmpfehlung(NICHT_NERVEN.empfehlungAbTagen)}</li>
        <li>{t.nervenUnter14}</li>
        <li>{t.nervenAbschalten}</li>
      </ul>
    </section>
  );
}
