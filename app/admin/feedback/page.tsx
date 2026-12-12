import type { Metadata } from "next";
import Link from "next/link";
import SchulFilter from "@/components/SchulFilter";
import { FEEDBACK_SORTIERUNG, FEEDBACK_STATUS, feedbackLesen, funktionName, type FeedbackSortierung, type FeedbackStatus } from "@/lib/feedback";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import FeedbackVerwalten from "./FeedbackVerwalten";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Filter = { status?: string; funktion?: string; seite?: string; schule?: string; sort?: string; id?: string };

const personPfad = (kurzId: string) => `/admin/nutzer/${kurzId.toLowerCase()}`;

/**
 * Admin → Postfach → Feedback (Etappe 3c): was über den Feedback-Knopf hereinkommt, neueste zuerst.
 * Filter Status (Standard: neu) und Funktion (erstes Stück des Pfads), 50 pro Seite. Antworten geht per Mail und ins Postfach der Person.
 */
export default async function FeedbackSeite({ searchParams }: { searchParams: Promise<Filter> }) {
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const p = await searchParams;
  const status: FeedbackStatus | "alle" = p.status === "alle" || (FEEDBACK_STATUS as readonly string[]).includes(p.status ?? "") ? (p.status as FeedbackStatus | "alle") : "neu";
  const funktion = typeof p.funktion === "string" && /^[\wäöüß-]{1,40}$/.test(p.funktion) ? p.funktion : "";
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  // Etappe 8: nach Schule filtern und sortieren
  const schule = schulFilterLesen(p.schule);
  // aus Admin → Postfach → Umfragen: nur dieses eine Feedback
  const nurId = p.id && /^[1-9]\d{0,8}$/.test(p.id) ? Number(p.id) : undefined;
  const sortierung: FeedbackSortierung = p.sort && p.sort in FEEDBACK_SORTIERUNG ? (p.sort as FeedbackSortierung) : "neu";
  const [{ eintraege, mehr, zahlen, funktionen }, schulen] = await Promise.all([
    feedbackLesen({ status: status === "alle" ? undefined : status, funktion: funktion || undefined, seite, schule, sortierung, id: nurId }),
    schulenMitPersonen(),
  ]);

  const link = (aend: Filter) => {
    const f: Filter = { status, funktion: funktion || undefined, schule: p.schule, sort: sortierung === "neu" ? undefined : sortierung, ...aend };
    const q = new URLSearchParams();
    if (f.status && f.status !== "neu") q.set("status", f.status);
    if (f.funktion) q.set("funktion", f.funktion);
    if (f.schule) q.set("schule", f.schule);
    if (f.sort && f.sort !== "neu") q.set("sort", f.sort);
    if (f.seite && f.seite !== "0") q.set("seite", f.seite);
    const qs = q.toString();
    return `/admin/feedback${qs ? `?${qs}` : ""}`;
  };

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>{t.titel}</h2>
      <p className="leise klein">
        {t.hinweisVor} <Link href="/admin/tester">{t.testerLink}</Link>
        {t.zwischen}
        {t.hinweisNach}
      </p>

      {nurId && (
        <p className="meldung klein">
          {t.nurId(nurId)} <Link href={link({})}>{t.alleZeigen}</Link>
        </p>
      )}
      <nav className="feedback-filter" aria-label={t.statusLabel}>
        {[...FEEDBACK_STATUS, "alle" as const].map((s) => (
          <Link key={s} href={link({ status: s, seite: undefined })} className="knopf geist klein" aria-current={s === status ? "page" : undefined} data-status={s}>
            {s === "alle" ? t.alle : t.status[s]} <b data-zahl>{zahlen[s]}</b>
          </Link>
        ))}
      </nav>
      {funktionen.length > 0 && (
        <nav className="feedback-filter" aria-label={t.funktionLabel}>
          <span className="leise klein">{t.funktionLabel}:</span>
          <Link href={link({ funktion: "", seite: undefined })} className="knopf geist klein" aria-current={!funktion ? "page" : undefined}>
            {t.alleKlein}
          </Link>
          {funktionen.map((f) => (
            <Link key={f.funktion} href={link({ funktion: f.funktion, seite: undefined })} className="knopf geist klein" aria-current={f.funktion === funktion ? "page" : undefined} data-funktion={f.funktion}>
              {t.funktion(f.funktion, funktionName(f.funktion))} <b>{f.n}</b>
            </Link>
          ))}
        </nav>
      )}

      <div className="reihe" style={{ gap: 8, alignItems: "flex-start" }}>
        <SchulFilter schulen={schulen} wert={schule === null ? "" : String(schule)} />
        <nav className="feedback-filter" aria-label={t.sortieren}>
          <span className="leise klein">{t.sortieren}:</span>
          {(Object.keys(FEEDBACK_SORTIERUNG) as FeedbackSortierung[]).map((s) => (
            <Link key={s} href={link({ sort: s, seite: undefined })} className="knopf geist klein" aria-current={s === sortierung ? "page" : undefined} data-sort={s}>
              {t.sortierungen[s]}
            </Link>
          ))}
        </nav>
      </div>

      {eintraege.length === 0 ? (
        <p className="leise">{status === "neu" ? t.keinNeues : t.nichtsGefunden}</p>
      ) : (
        <ul className="feedback-liste">
          {eintraege.map((e) => (
            <li key={e.id} className={`feedback-eintrag${e.status === "neu" ? " neu" : ""}`} data-feedback={e.id}>
              <div className="feedback-meta">
                <span className="abzeichen grau" data-feld="status">
                  {t.status[e.status as FeedbackStatus] ?? e.status}
                </span>
                {e.userId && e.nummer && e.kurzId ? (
                  <Link href={personPfad(e.kurzId)} data-feld="person">
                    <b>{e.name}</b> <span className="mono">#{e.nummer}</span>
                  </Link>
                ) : e.kontaktEmail ? (
                  <span data-feld="person">
                    <b>{e.kontaktName || t.ohneNamen}</b> <span className="mono">{e.kontaktEmail}</span>
                  </span>
                ) : (
                  <span>{t.geloeschtePerson}</span>
                )}
                {e.schule && <span data-feld="schule">{e.schule}</span>}
                <span data-feld="funktion">{t.funktion(e.funktion, funktionName(e.funktion))}</span>
                <span className="mono" data-feld="seite" title={t.seite}>
                  {e.seite}
                </span>
                <span data-feld="geraet">{e.geraet}</span>
                <span data-feld="zeit">{datumMitZeit(e.erstelltAm)}</span>
              </div>
              <p className="feedback-text">{e.text}</p>
              {e.bild && (
                <a className="feedback-bild" href={`/api/admin/feedback/${e.id}/bild`} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- geprüftes Bild, nur für den Admin ausgeliefert */}
                  <img src={`/api/admin/feedback/${e.id}/bild`} alt={t.bildAlt} loading="lazy" />
                </a>
              )}
              {e.antwort && (
                <p className="feedback-antwort" data-feld="antwort">
                  <b>{t.deineAntwort(e.beantwortetAm ? datumMitZeit(e.beantwortetAm) : null)}</b> {e.antwort}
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
              {t.neuere}
            </Link>
          ) : (
            <span />
          )}
          <span className="leise klein">{t.seiteNr(seite + 1)}</span>
          {mehr ? (
            <Link href={link({ seite: String(seite + 1) })} className="knopf geist klein">
              {t.aeltere}
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </section>
  );
}
