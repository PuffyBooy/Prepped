import Link from "next/link";
import { NAMENS_FELD_NAME, unpassendeNamenFinden } from "@/lib/namen-admin";
import { NAMENS_GRUND_NAME } from "@/lib/namenspruefung";
import { adminPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import NamenAktionen from "./NamenAktionen";
import "@/components/fehler-melden.css";

export const metadata = { title: "Namen prüfen" };

const ROLLE: Record<string, string> = { mitglied: "Schüler:in", lehrkraft: "Lehrkraft", admin: "Admin" };

/**
 * Admin → Personen → Namen prüfen: bestehende Konten mit unpassendem Benutzernamen oder Vor-/Nachnamen (lib/namen-admin.ts).
 * Je Fund: welches Feld, Grund, erkanntes Wort – und „Benutzernamen zurücksetzen“, „Namen leeren“, „Passt (ist ok)“.
 */
export default async function NamenSeite() {
  await adminPflicht();
  const funde = await unpassendeNamenFinden();

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>Namen prüfen</h2>
      <p className="leise klein">
        Durchsucht alle Konten (außer Admins) nach Benutzernamen, Vor- und Nachnamen mit Beleidigungen, sexuellen Begriffen, Hass, Extremismus, Gewalt
        oder Drogen – und nach Namen, die nach Team, Lehrkraft oder Prepped klingen (bei Lehrkräften erlaubt). Neue Namen werden beim Registrieren und
        Umbenennen schon automatisch geprüft; diese Liste ist für bestehende Konten. „Zurücksetzen“ vergibt einen neutralen Benutzernamen, den die Person
        sofort selbst ändern kann; „Namen leeren“ löscht den Vor-/Nachnamen, er wird beim nächsten Besuch neu abgefragt. Die Person bekommt jeweils eine
        Mail (wenn sie eine Adresse hat). „Passt“ nimmt das Konto aus der Liste, bis sich ein Name ändert.
      </p>

      {funde.length === 0 ? (
        <p className="leise">Keine unpassenden Namen gefunden.</p>
      ) : (
        <>
          <p className="klein">
            <b data-zahl>{funde.length}</b> {funde.length === 1 ? "Konto" : "Konten"} mit Treffer
          </p>
          <ul className="feedback-liste">
            {funde.map((f) => (
              <li key={f.id} className="feedback-eintrag" data-konto={f.id}>
                <div className="feedback-meta">
                  <Link href={`/admin/nutzer/${f.kurzId.toLowerCase()}`} data-feld="person">
                    <b>@{f.benutzername || "(ohne Benutzername)"}</b>
                  </Link>
                  <span data-feld="klarname">{`${f.vorname} ${f.nachname}`.trim() || <span className="leise">(kein Name)</span>}</span>
                  <span className="abzeichen grau" data-feld="rolle">
                    {ROLLE[f.rolle] ?? f.rolle}
                  </span>
                  {f.gesperrt && <span className="abzeichen warn">gesperrt</span>}
                  <span data-feld="zeit" className="leise">
                    seit {datumKurz(f.erstelltAm)}
                  </span>
                  {!f.email && <span className="leise klein">keine Mail-Adresse</span>}
                </div>
                <ul className="stapel klein" style={{ gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
                  {f.treffer.map((t) => (
                    <li key={t.feld} data-treffer={t.feld}>
                      <b>{NAMENS_FELD_NAME[t.feld]}</b> „{t.wert}“ · <span className="abzeichen warn">{NAMENS_GRUND_NAME[t.grund]}</span> · erkannt:{" "}
                      <span className="mono">{t.wort}</span>
                    </li>
                  ))}
                </ul>
                <NamenAktionen userId={f.id} benutzername={f.treffer.some((t) => t.feld === "benutzername")} klarname={f.treffer.some((t) => t.feld !== "benutzername")} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
