import Link from "next/link";
import { unpassendeNamenFinden } from "@/lib/namen-admin";
import { spracheAktuell } from "@/lib/sprache-server";
import { adminPflicht } from "@/lib/session";
import { datumKurzIn } from "../texte";
import { TEXTE } from "./texte";
import NamenAktionen from "./NamenAktionen";
import "@/components/fehler-melden.css";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Admin → Personen → Namen prüfen: bestehende Konten mit unpassendem Benutzernamen oder Vor-/Nachnamen (lib/namen-admin.ts).
 * Je Fund: welches Feld, Grund, erkanntes Wort – und „Benutzernamen zurücksetzen“, „Namen leeren“, „Passt (ist ok)“.
 */
export default async function NamenSeite() {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const funde = await unpassendeNamenFinden();

  return (
    <section className="panel stapel" style={{ gap: 14 }}>
      <h2>{t.titel}</h2>
      <p className="leise klein">{t.erklaerung}</p>

      {funde.length === 0 ? (
        <p className="leise">{t.keine}</p>
      ) : (
        <>
          <p className="klein">
            <b data-zahl>{funde.length}</b>
            {t.anzahl(funde.length)}
          </p>
          <ul className="feedback-liste">
            {funde.map((f) => (
              <li key={f.id} className="feedback-eintrag" data-konto={f.id}>
                <div className="feedback-meta">
                  <Link href={`/admin/nutzer/${f.kurzId.toLowerCase()}`} data-feld="person">
                    <b>@{f.benutzername || t.ohneBenutzername}</b>
                  </Link>
                  <span data-feld="klarname">{`${f.vorname} ${f.nachname}`.trim() || <span className="leise">{t.keinName}</span>}</span>
                  <span className="abzeichen grau" data-feld="rolle">
                    {t.rolle[f.rolle] ?? f.rolle}
                  </span>
                  {f.gesperrt && <span className="abzeichen warn">{t.gesperrt}</span>}
                  <span data-feld="zeit" className="leise">
                    {t.seit(datumKurzIn(f.erstelltAm, sprache))}
                  </span>
                  {!f.email && <span className="leise klein">{t.keineMail}</span>}
                </div>
                <ul className="stapel klein" style={{ gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
                  {f.treffer.map((tr) => (
                    <li key={tr.feld} data-treffer={tr.feld}>
                      <b>{t.feld[tr.feld]}</b> „{tr.wert}“ · <span className="abzeichen warn">{t.grund[tr.grund]}</span>
                      {t.erkannt}{" "}
                      <span className="mono">{tr.wort}</span>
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
