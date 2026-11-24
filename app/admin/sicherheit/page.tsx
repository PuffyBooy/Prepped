import type { Metadata } from "next";
import Link from "next/link";
import { adminPflicht } from "@/lib/session";
import { schluesselwechselAngefordert, sicherheitPruefen } from "@/lib/sicherheit";
import { serverStatusLesen } from "@/lib/system";
import { datumMitZeit } from "@/lib/zeit";
import SchluesselKnopf from "./SchluesselKnopf";

export const metadata: Metadata = { title: "Sicherheit" };

/** Admin → Einstellungen → Sicherheit: Ampel mit dem Weg zur Lösung, neuer Hauptschlüssel */
export default async function SicherheitSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [pruefungen, server, angefordert] = await Promise.all([sicherheitPruefen(), serverStatusLesen(), schluesselwechselAngefordert()]);
  const offen = pruefungen.filter((p) => p.ampel === "fehler" || p.ampel === "warnung").length;
  const s = server?.schluessel;

  return (
    <>
      <section className="panel stapel">
        <h2>Sicherheit</h2>
        <p className="leise klein">
          {offen === 0 ? "Alles im grünen Bereich." : `${offen === 1 ? "Ein Punkt" : `${offen} Punkte`} zum Anschauen – jeweils mit dem Weg zur Lösung.`}
        </p>
        <div className="ampel-raster" id="ampel">
          {pruefungen.map((p) => (
            <div key={p.id} className={`ampel ${p.ampel}`} data-pruefung={p.id}>
              <span className="name">{p.name}</span>
              <b>{p.wert}</b>
              <span className="leise klein">{p.hilfe}</span>
              {p.link && (
                <Link href={p.link.href} className="klein">
                  {p.link.text} →
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="panel stapel" id="schluessel">
        <h2>Neuer Hauptschlüssel</h2>
        <p className="klein">
          Der Hauptschlüssel steht nur am Server. Damit sind die Einstellungen verschlüsselt (KI-Key, Mail-Passwort, Kalender-Links) und die Anmeldungen
          unterschrieben. Ein neuer Schlüssel lohnt sich, wenn jemand die Server-Dateien gesehen haben könnte – oder einfach einmal im Jahr.
        </p>
        <ul className="klein stapel" style={{ gap: 2, paddingLeft: 18, margin: 0 }}>
          <li>Vorher wird die Datenbank gesichert, dann alles umgeschlüsselt. Klappt etwas nicht, bleibt alles, wie es war.</li>
          <li>Die Seite ist dabei etwa eine halbe Minute weg.</li>
          <li>Danach sind alle abgemeldet und melden sich neu an – Passwörter und Zwei-Faktor bleiben gleich.</li>
          <li>Der alte Schlüssel bleibt am Server in backups/ – den braucht nur, wer ein Backup von vor dem Wechsel einspielt.</li>
        </ul>
        {s?.zeit && (
          <p className={`meldung ${s.ok === "1" ? "ok" : "fehler"} klein`} id="schluessel-stand">
            Letzter Wechsel {datumMitZeit(s.zeit)}: {s.text}
          </p>
        )}
        <SchluesselKnopf angefordert={Boolean(angefordert)} />
      </section>
    </>
  );
}
