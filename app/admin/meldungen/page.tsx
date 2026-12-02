import Link from "next/link";
import { GRUND_TEXT, MELDUNG_STATUS, meldungenLesen, STATUS_TEXT, type MeldungStatus } from "@/lib/meldungen";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import MeldungVerwalten from "./MeldungVerwalten";
import "@/components/fehler-melden.css";

export const metadata = { title: "Meldungen" };

type Filter = { status?: string; seite?: string };

const personPfad = (nummer: number) => `/admin/nutzer?q=${encodeURIComponent(`#${nummer}`)}`;

/**
 * Admin → Postfach → Meldungen (Etappe 4): was über „Fehler melden“ auf Lernseiten hereinkommt und was die Vorprüfung des
 * Schüler-Uploads meldet, neueste zuerst. Filter Status (Standard: neu), 50 pro Seite. Je Meldung: Grund, Text, Seite,
 * Gruppe, Person, Quelle – und „Ausblenden“ (ein Klick), „Erledigt“, „Ablehnen“, jeweils mit Begründung an die Person.
 */
export default async function MeldungenSeite({ searchParams }: { searchParams: Promise<Filter> }) {
  await adminPflicht();
  const p = await searchParams;
  const status: MeldungStatus | "alle" = p.status === "alle" || (MELDUNG_STATUS as readonly string[]).includes(p.status ?? "") ? (p.status as MeldungStatus | "alle") : "neu";
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  const { eintraege, mehr, zahlen } = await meldungenLesen({ status: status === "alle" ? undefined : status, seite });

  const link = (aend: Filter) => {
    const f: Filter = { status, ...aend };
    const q = new URLSearchParams();
    if (f.status && f.status !== "neu") q.set("status", f.status);
    if (f.seite && f.seite !== "0") q.set("seite", f.seite);
    const t = q.toString();
    return `/admin/meldungen${t ? `?${t}` : ""}`;
  };

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>Meldungen</h2>
      <p className="leise klein">
        Kommen über „Fehler melden“ auf Lernseiten (wer den Knopf sieht, stellst du unter <Link href="/admin/tester">Tester &amp; Schalter</Link> ein) und von
        der Vorprüfung beim Schüler-Upload. „Ausblenden“ macht die Seite sofort unsichtbar. Deine Entscheidung – mit Begründung, wenn du willst – sieht die
        meldende Person in ihrem Postfach, mit Begründung auch per Mail.
      </p>

      <nav className="feedback-filter" aria-label="Status">
        {[...MELDUNG_STATUS, "alle" as const].map((s) => (
          <Link key={s} href={link({ status: s, seite: undefined })} className="knopf geist klein" aria-current={s === status ? "page" : undefined} data-status={s}>
            {s === "alle" ? "Alle" : STATUS_TEXT[s]} <b data-zahl>{zahlen[s]}</b>
          </Link>
        ))}
      </nav>

      {eintraege.length === 0 ? (
        <p className="leise">{status === "neu" ? "Keine offenen Meldungen." : "Nichts gefunden."}</p>
      ) : (
        <ul className="feedback-liste">
          {eintraege.map((e) => {
            const fach = e.themaId.split("/")[0];
            const bearbeiten = e.seiteId ? `/baukasten/${e.seiteId}` : `/admin/faecher/${fach}`;
            return (
              <li key={e.id} className={`feedback-eintrag${e.status === "neu" ? " neu" : ""}`} data-meldung={e.id}>
                <div className="feedback-meta">
                  <span className="abzeichen grau" data-feld="status">
                    {STATUS_TEXT[e.status as MeldungStatus] ?? e.status}
                  </span>
                  <b data-feld="grund">{GRUND_TEXT[e.grund] ?? e.grund}</b>
                  {e.quelle === "vorpruefung" ? (
                    <span data-feld="quelle">Vorprüfung (automatisch)</span>
                  ) : e.userId && e.nummer ? (
                    <Link href={personPfad(e.nummer)} data-feld="person">
                      {e.name} <span className="mono">#{e.nummer}</span>
                    </Link>
                  ) : (
                    <span>(gelöschte Person)</span>
                  )}
                  <span data-feld="zeit">{datumMitZeit(e.erstelltAm)}</span>
                </div>
                <div className="meldung-ort">
                  {e.pfad ? (
                    <Link href={e.pfad} data-feld="seite" target="_blank">
                      {e.seiteTitel ?? e.pfad}
                    </Link>
                  ) : (
                    <span data-feld="seite">{e.seiteTitel ?? e.themaId}</span>
                  )}
                  <span className="mono leise">{e.themaId}</span>
                  {e.seiteId && e.seiteSichtbar === false && <span className="abzeichen warn">unsichtbar</span>}
                  {e.klasseId && (
                    <Link href={`/admin/klassen/${e.klasseId}`} data-feld="gruppe">
                      Gruppe: {e.gruppe ?? `#${e.klasseId}`}
                    </Link>
                  )}
                  <Link href={bearbeiten} data-feld="bearbeiten">
                    {e.seiteId ? "Im Baukasten bearbeiten" : "Thema bearbeiten"}
                  </Link>
                </div>
                {e.text && <p className="feedback-text">{e.text}</p>}
                {e.stoffBauId && (
                  <p className="meldung-stapel" data-feld="stapel">
                    <b>Stapel #{e.stoffBauId}</b>
                    {e.stapel ? ` · ${e.stapel.status} · hochgeladen ${datumMitZeit(e.stapel.erstelltAm)}` : " (gelöscht)"}
                    {e.stapel?.grund && (
                      <>
                        <br />
                        Vorprüfung: {e.stapel.grund}
                      </>
                    )}
                  </p>
                )}
                {e.antwort && (
                  <p className="feedback-antwort" data-feld="antwort">
                    <b>Deine Begründung{e.bearbeitetAm ? ` (${datumMitZeit(e.bearbeitetAm)})` : ""}:</b> {e.antwort}
                  </p>
                )}
                <MeldungVerwalten id={e.id} status={e.status} person={e.quelle === "person" && Boolean(e.userId)} hatEmail={Boolean(e.email)} ziel={e.seiteId ? "seite" : "thema"} />
              </li>
            );
          })}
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
