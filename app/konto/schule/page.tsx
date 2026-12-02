import type { Metadata } from "next";
import { SCHUL_ROLLEN } from "@/lib/schulen";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import CodeEinloesen from "../CodeEinloesen";
import EinladeLink from "../EinladeLink";
import KontoSymbol from "../KontoSymbol";
import MeineSchulen from "../MeineSchulen";
import { kontoKlassen, kontoNutzer, kontoSchulen } from "../konto-daten";

export const metadata: Metadata = { title: "Schule und Klassen – Mein Konto" };

export default async function SchulSeite() {
  const nutzer = await kontoNutzer();
  const [schulen, klassen] = await Promise.all([kontoSchulen(nutzer.id), kontoKlassen(nutzer)]);
  const lehrkraft = nutzer.rolle !== "mitglied";
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="schule" />
      <MeineSchulen
        nurAnsehen={Boolean(nutzer.ansichtVon)}
        schulen={schulen.map((m) => ({
          id: m.schule.id,
          slug: m.schule.slug,
          name: m.schule.name,
          ort: [m.schule.plz, m.schule.ort].filter(Boolean).join(" "),
          rolleText: SCHUL_ROLLEN[m.rolle] ?? m.rolle,
          bestaetigtDurch: m.bestaetigtDurch,
          haupt: m.haupt,
          mailDomains: m.schule.mailDomains,
        }))}
      />
      <section className="konto-karte" id="klassen">
        <h2>{lehrkraft ? "Meine Klassen und Gruppen" : "Klassen und Gruppen"}</h2>
        {klassen.length === 0 ? (
          <p className="leise klein">{lehrkraft ? "Du unterrichtest noch keine Klasse." : "Du bist noch in keiner Klasse oder Gruppe. Mit einem Code von deiner Lehrkraft kommst du hinein."}</p>
        ) : (
          <div className="konto-zeilen">
            {klassen.map((k) => (
              <div className="konto-zeile" key={k.id}>
                <span className="konto-sym-box">
                  <KontoSymbol name="gruppe" />
                </span>
                <div className="konto-zeile-text">
                  <b>{k.name}</b>
                  <span>{lehrkraft ? "du unterrichtest hier" : "du bist dabei"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <EinladeLink nutzer={nutzer} />
      {!nutzer.ansichtVon && <CodeEinloesen text="Ein Feld für alle Codes: Klassen-Code, Gruppen-Code, Zugangscode oder Plus-Code. Prepped erkennt selbst, was es ist." />}
    </div>
  );
}
