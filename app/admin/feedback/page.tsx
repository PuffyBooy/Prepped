import Link from "next/link";
import { FEEDBACK_STATUS, feedbackLesen, funktionName, STATUS_TEXT, type FeedbackStatus } from "@/lib/feedback";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import FeedbackVerwalten from "./FeedbackVerwalten";

export const metadata = { title: "Feedback" };

type Filter = { status?: string; funktion?: string; seite?: string };

const personPfad = (nummer: number) => `/admin/nutzer?q=${encodeURIComponent(`#${nummer}`)}`;

/**
 * Admin → Postfach → Feedback (Etappe 3c): was über den Feedback-Knopf hereinkommt, neueste zuerst.
 * Filter Status (Standard: neu) und Funktion (erstes Stück des Pfads), 50 pro Seite. Antworten geht per Mail und ins Postfach der Person.
 */
export default async function FeedbackSeite({ searchParams }: { searchParams: Promise<Filter> }) {
  await adminPflicht();
  const p = await searchParams;
  const status: FeedbackStatus | "alle" = p.status === "alle" || (FEEDBACK_STATUS as readonly string[]).includes(p.status ?? "") ? (p.status as FeedbackStatus | "alle") : "neu";
  const funktion = typeof p.funktion === "string" && /^[\wäöüß-]{1,40}$/.test(p.funktion) ? p.funktion : "";
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  const { eintraege, mehr, zahlen, funktionen } = await feedbackLesen({ status: status === "alle" ? undefined : status, funktion: funktion || undefined, seite });

  const link = (aend: Filter) => {
    const f: Filter = { status, funktion: funktion || undefined, ...aend };
    const q = new URLSearchParams();
    if (f.status && f.status !== "neu") q.set("status", f.status);
    if (f.funktion) q.set("funktion", f.funktion);
    if (f.seite && f.seite !== "0") q.set("seite", f.seite);
    const t = q.toString();
    return `/admin/feedback${t ? `?${t}` : ""}`;
  };

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>Feedback</h2>
      <p className="leise klein">
        Kommt über den Knopf „Feedback“ (wer ihn sieht, stellst du unter <Link href="/admin/tester">Tester &amp; Schalter</Link> ein). Seite und Gerät
        gehen automatisch mit. Deine Antwort bekommt die Person per Mail (wenn sie eine echte Adresse hat) und in ihrem Postfach; das Feedback ist dann erledigt.
      </p>

      <nav className="feedback-filter" aria-label="Status">
        {[...FEEDBACK_STATUS, "alle" as const].map((s) => (
          <Link key={s} href={link({ status: s, seite: undefined })} className="knopf geist klein" aria-current={s === status ? "page" : undefined} data-status={s}>
            {s === "alle" ? "Alle" : STATUS_TEXT[s]} <b data-zahl>{zahlen[s]}</b>
          </Link>
        ))}
      </nav>
      {funktionen.length > 0 && (
        <nav className="feedback-filter" aria-label="Funktion">
          <span className="leise klein">Funktion:</span>
          <Link href={link({ funktion: "", seite: undefined })} className="knopf geist klein" aria-current={!funktion ? "page" : undefined}>
            alle
          </Link>
          {funktionen.map((f) => (
            <Link key={f.funktion} href={link({ funktion: f.funktion, seite: undefined })} className="knopf geist klein" aria-current={f.funktion === funktion ? "page" : undefined} data-funktion={f.funktion}>
              {funktionName(f.funktion)} <b>{f.n}</b>
            </Link>
          ))}
        </nav>
      )}

      {eintraege.length === 0 ? (
        <p className="leise">{status === "neu" ? "Kein neues Feedback." : "Nichts gefunden."}</p>
      ) : (
        <ul className="feedback-liste">
          {eintraege.map((e) => (
            <li key={e.id} className={`feedback-eintrag${e.status === "neu" ? " neu" : ""}`} data-feedback={e.id}>
              <div className="feedback-meta">
                <span className="abzeichen grau" data-feld="status">
                  {STATUS_TEXT[e.status as FeedbackStatus] ?? e.status}
                </span>
                {e.userId && e.nummer ? (
                  <Link href={personPfad(e.nummer)} data-feld="person">
                    <b>{e.name}</b> <span className="mono">#{e.nummer}</span>
                  </Link>
                ) : e.kontaktEmail ? (
                  <span data-feld="person">
                    <b>{e.kontaktName || "(ohne Namen)"}</b> <span className="mono">{e.kontaktEmail}</span>
                  </span>
                ) : (
                  <span>(gelöschte Person)</span>
                )}
                <span data-feld="funktion">{funktionName(e.funktion)}</span>
                <span className="mono" data-feld="seite" title="Seite">
                  {e.seite}
                </span>
                <span data-feld="geraet">{e.geraet}</span>
                <span data-feld="zeit">{datumMitZeit(e.erstelltAm)}</span>
              </div>
              <p className="feedback-text">{e.text}</p>
              {e.bild && (
                <a className="feedback-bild" href={`/api/admin/feedback/${e.id}/bild`} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- geprüftes Bild, nur für den Admin ausgeliefert */}
                  <img src={`/api/admin/feedback/${e.id}/bild`} alt="Bildschirmfoto zum Feedback" loading="lazy" />
                </a>
              )}
              {e.antwort && (
                <p className="feedback-antwort" data-feld="antwort">
                  <b>Deine Antwort{e.beantwortetAm ? ` (${datumMitZeit(e.beantwortetAm)})` : ""}:</b> {e.antwort}
                </p>
              )}
              <FeedbackVerwalten id={e.id} status={e.status as FeedbackStatus} hatEmail={Boolean(e.email)} beantwortet={Boolean(e.antwort)} />
            </li>
          ))}
        </ul>
      )}

      {(seite > 0 || mehr) && (
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          {seite > 0 ? (
            <Link href={link({ seite: String(seite - 1) })} className="knopf geist klein">
              ← Neuere
            </Link>
          ) : (
            <span />
          )}
          <span className="leise klein">Seite {seite + 1}</span>
          {mehr ? (
            <Link href={link({ seite: String(seite + 1) })} className="knopf geist klein">
              Ältere →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </section>
  );
}
