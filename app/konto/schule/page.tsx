import type { Metadata } from "next";
import { SCHUL_ROLLEN } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import CodeEinloesen from "../CodeEinloesen";
import EinladeLink from "../EinladeLink";
import KontoSymbol from "../KontoSymbol";
import MeineSchulen from "../MeineSchulen";
import { kontoKlassen, kontoNutzer, kontoSchulen } from "../konto-daten";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.schule };
}

export default async function SchulSeite() {
  const nutzer = await kontoNutzer();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].schule;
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
          rolleText: (sprache === "de" ? SCHUL_ROLLEN[m.rolle] : t.rollen[m.rolle]) ?? m.rolle,
          bestaetigtDurch: m.bestaetigtDurch,
          haupt: m.haupt,
          mailDomains: m.schule.mailDomains,
        }))}
      />
      <section className="konto-karte" id="klassen">
        <h2>{lehrkraft ? "Meine Klassen und Gruppen" : t.klassenTitel}</h2>
        {klassen.length === 0 ? (
          <p className="leise klein">{lehrkraft ? "Du unterrichtest noch keine Klasse." : t.keineKlasse}</p>
        ) : (
          <div className="konto-zeilen">
            {klassen.map((k) => (
              <div className="konto-zeile" key={k.id}>
                <span className="konto-sym-box">
                  <KontoSymbol name="gruppe" />
                </span>
                <div className="konto-zeile-text">
                  <b>{k.name}</b>
                  <span>{lehrkraft ? "du unterrichtest hier" : t.dabei}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <EinladeLink nutzer={nutzer} />
      {!nutzer.ansichtVon && <CodeEinloesen text={t.codeText} />}
    </div>
  );
}
