import type { Metadata } from "next";
import Link from "next/link";
import { adminPflicht } from "@/lib/session";
import { schluesselwechselAngefordert, sicherheitPruefen } from "@/lib/sicherheit";
import { serverStatusLesen } from "@/lib/system";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn } from "../system/datum";
import { schluesselListe } from "@/lib/hq/schluessel";
import HqSchluessel from "./HqSchluessel";
import SchluesselKnopf from "./SchluesselKnopf";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Admin → System → Sicherheit: Ampel mit dem Weg zur Lösung, neuer Hauptschlüssel */
export default async function SicherheitSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [pruefungen, server, angefordert, hqListe] = await Promise.all([sicherheitPruefen(), serverStatusLesen(), schluesselwechselAngefordert(), schluesselListe()]);
  const offen = pruefungen.filter((p) => p.ampel === "fehler" || p.ampel === "warnung").length;
  const s = server?.schluessel;

  return (
    <>
      <section className="panel stapel">
        <h2>{t.titel}</h2>
        <p className="leise klein">
          {offen === 0 ? t.allesGruen : t.offen(offen)}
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
        <h2>{t.neuerSchluessel}</h2>
        <p className="klein">{t.hilfe}</p>
        <ul className="klein stapel" style={{ gap: 2, paddingLeft: 18, margin: 0 }}>
          {t.punkte.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        {s?.zeit && (
          <p className={`meldung ${s.ok === "1" ? "ok" : "fehler"} klein`} id="schluessel-stand">
            {t.letzterWechsel(datumMitZeitIn(s.zeit, sprache))}
            {s.text}
          </p>
        )}
        <SchluesselKnopf angefordert={Boolean(angefordert)} />
      </section>

      <section className="panel stapel" id="hq-schluessel">
        <h2>{t.hqTitel}</h2>
        <p className="klein">{t.hqHilfe}</p>
        <HqSchluessel
          liste={hqListe.map((z) => ({
            id: z.id,
            name: z.name,
            praefix: z.praefix,
            erstellt: datumMitZeitIn(z.erstelltAm, sprache),
            benutzt: z.zuletztBenutztAm ? datumMitZeitIn(z.zuletztBenutztAm, sprache) : "",
            gesperrt: Boolean(z.gesperrtAm),
          }))}
        />
      </section>
    </>
  );
}
