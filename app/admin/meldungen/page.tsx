import type { Metadata } from "next";
import Link from "next/link";
import { MELDUNG_STATUS, meldungenLesen, type MeldungStatus } from "@/lib/meldungen";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import MeldungVerwalten from "./MeldungVerwalten";
import WebbildVerwalten from "./WebbildVerwalten";
import { TEXTE } from "./texte";
import "@/components/fehler-melden.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Filter = { status?: string; seite?: string };

const personPfad = (nummer: number) => `/admin/nutzer?q=${encodeURIComponent(`#${nummer}`)}`;

/**
 * Admin → Postfach → Meldungen (Etappe 4): was über „Fehler melden“ auf Lernseiten hereinkommt und was die Vorprüfung des
 * Schüler-Uploads meldet, neueste zuerst. Filter Status (Standard: neu), 50 pro Seite. Je Meldung: Grund, Text, Seite,
 * Gruppe, Person, Quelle – und „Ausblenden“ (ein Klick), „Erledigt“, „Ablehnen“, jeweils mit Begründung an die Person.
 * Kinderschutz: auch Meldungen zu Personen, Gruppen, Dateien, Fragen und Einladungen (art) – mit betroffener Person,
 * „unter 14“-Hinweis und „Entfernen“ (Begründung geht dann auch an die betroffene Person, DSA Art. 17).
 */
export default async function MeldungenSeite({ searchParams }: { searchParams: Promise<Filter> }) {
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const p = await searchParams;
  const status: MeldungStatus | "alle" = p.status === "alle" || (MELDUNG_STATUS as readonly string[]).includes(p.status ?? "") ? (p.status as MeldungStatus | "alle") : "neu";
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  const { eintraege, mehr, zahlen } = await meldungenLesen({ status: status === "alle" ? undefined : status, seite });

  const link = (aend: Filter) => {
    const f: Filter = { status, ...aend };
    const q = new URLSearchParams();
    if (f.status && f.status !== "neu") q.set("status", f.status);
    if (f.seite && f.seite !== "0") q.set("seite", f.seite);
    const qs = q.toString();
    return `/admin/meldungen${qs ? `?${qs}` : ""}`;
  };

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>{t.titel}</h2>
      <p className="leise klein">
        {t.hinweisVor} <Link href="/admin/tester">{t.testerLink}</Link>
        {t.zwischen}
        {t.hinweisNach}
      </p>

      <nav className="feedback-filter" aria-label={t.statusLabel}>
        {[...MELDUNG_STATUS, "alle" as const].map((s) => (
          <Link key={s} href={link({ status: s, seite: undefined })} className="knopf geist klein" aria-current={s === status ? "page" : undefined} data-status={s}>
            {s === "alle" ? t.alle : t.status[s]} <b data-zahl>{zahlen[s]}</b>
          </Link>
        ))}
      </nav>

      {eintraege.length === 0 ? (
        <p className="leise">{status === "neu" ? t.keineOffenen : t.nichtsGefunden}</p>
      ) : (
        <ul className="feedback-liste">
          {eintraege.map((e) => {
            const fach = e.themaId.split("/")[0];
            const bearbeiten = e.seiteId ? `/baukasten/${e.seiteId}` : `/admin/faecher/${fach}`;
            const kontakt = e.art !== "seite";
            return (
              <li key={e.id} className={`feedback-eintrag${e.status === "neu" ? " neu" : ""}`} data-meldung={e.id}>
                <div className="feedback-meta">
                  <span className="abzeichen grau" data-feld="status">
                    {t.status[e.status as MeldungStatus] ?? e.status}
                  </span>
                  <b data-feld="grund">{t.gruende[e.grund] ?? e.grund}</b>
                  {e.quelle === "vorpruefung" ? (
                    <span data-feld="quelle">{t.vorpruefungAuto}</span>
                  ) : e.userId && e.nummer ? (
                    <Link href={personPfad(e.nummer)} data-feld="person">
                      {e.name} <span className="mono">#{e.nummer}</span>
                    </Link>
                  ) : (
                    <span>{t.geloeschtePerson}</span>
                  )}
                  <span data-feld="zeit">{datumMitZeit(e.erstelltAm)}</span>
                </div>
                {kontakt ? (
                  <div className="meldung-ort" data-feld="ziel">
                    <span className="abzeichen" data-feld="art">
                      {t.arten[e.art] ?? e.art}
                    </span>
                    <b>{e.objektText}</b>
                    {e.zielUserId && e.zielNummer ? (
                      <Link href={personPfad(e.zielNummer)} data-feld="betroffen">
                        {t.betroffen(e.zielName ?? "", e.zielNummer)}
                      </Link>
                    ) : null}
                    {e.zielUnter14 && <span className="abzeichen warn">{t.unter14}</span>}
                    {e.klasseId && (
                      <Link href={`/admin/klassen/${e.klasseId}`} data-feld="gruppe">
                        {t.gruppe(e.gruppe ?? `#${e.klasseId}`)}
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="meldung-ort">
                    {e.pfad ? (
                      <Link href={e.pfad} data-feld="seite" target="_blank">
                        {e.seiteTitel ?? e.pfad}
                      </Link>
                    ) : (
                      <span data-feld="seite">{e.seiteTitel ?? e.themaId}</span>
                    )}
                    <span className="mono leise">{e.themaId}</span>
                    {e.seiteId && e.seiteSichtbar === false && <span className="abzeichen warn">{t.unsichtbar}</span>}
                    {e.klasseId && (
                      <Link href={`/admin/klassen/${e.klasseId}`} data-feld="gruppe">
                        {t.gruppe(e.gruppe ?? `#${e.klasseId}`)}
                      </Link>
                    )}
                    <Link href={bearbeiten} data-feld="bearbeiten">
                      {e.seiteId ? t.imBaukasten : t.themaBearbeiten}
                    </Link>
                  </div>
                )}
                {e.text && <p className="feedback-text">{e.text}</p>}
                {e.materialId && <WebbildVerwalten materialId={e.materialId} />}
                {e.stoffBauId && (
                  <p className="meldung-stapel" data-feld="stapel">
                    <b>{t.stapel(e.stoffBauId)}</b>
                    {e.stapel ? t.hochgeladen(e.stapel.status, datumMitZeit(e.stapel.erstelltAm)) : t.stapelGeloescht}
                    {e.stapel?.grund && (
                      <>
                        <br />
                        {t.vorpruefung(e.stapel.grund)}
                      </>
                    )}
                  </p>
                )}
                {e.antwort && (
                  <p className="feedback-antwort" data-feld="antwort">
                    <b>{t.deineBegruendung(e.bearbeitetAm ? datumMitZeit(e.bearbeitetAm) : null)}</b> {e.antwort}
                  </p>
                )}
                <MeldungVerwalten id={e.id} status={e.status} person={e.quelle === "person" && (Boolean(e.userId) || (kontakt && Boolean(e.zielUserId)))} hatEmail={Boolean(e.email)} ziel={kontakt ? (e.art as "person" | "gruppe" | "datei" | "frage" | "einladung") : e.seiteId ? "seite" : "thema"} />
              </li>
            );
          })}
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
