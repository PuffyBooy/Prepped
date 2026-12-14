import type { Metadata } from "next";
import Link from "next/link";
import ElternBereich from "@/components/ElternBereich";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, elternPflichtAn } from "@/lib/eltern";
import { istBeta, schalterAn } from "@/lib/schalter";
import { lernenZeigenLesen } from "@/lib/wer-lernt-was";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import LernenZeigen from "../LernenZeigen";
import KlassenPulsWahl from "../KlassenPulsWahl";
import { pulsAusLesen } from "@/lib/klassen-puls";
import MeineDaten from "../MeineDaten";
import { kontoNutzer } from "../konto-daten";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.daten };
}

export default async function DatenSeite() {
  const nutzer = await kontoNutzer();
  const t = TEXTE[await spracheAktuell()].daten;
  const [ki, elternAn] = await Promise.all([kiEinwilligungLesen(nutzer.id), elternPflichtAn(nutzer)]);
  // Etappe 4: Alter und Eltern (nur Schüler:innen: Schalter „eltern_zustimmung“ an oder noch kein „mindestens 14“, lib/eltern.ts elternPflichtAn)
  const eltern = elternAn ? await elternAnzeige(nutzer.id) : null;
  // Etappe 5: „In meinen Gruppen zeigen, was ich lerne“ (Schalter „wer_lernt_was“)
  const lernenZeigen = (await schalterAn("wer_lernt_was", nutzer)) ? await lernenZeigenLesen(nutzer.id) : null;
  const lernenBeta = await istBeta("wer_lernt_was");
  // Ausbau interaktiv: Klassen-Puls (Schalter „klassen_puls“, nur Schüler:innen) – aus = nicht sehen und nicht mitgezählt
  const pulsAn = nutzer.rolle === "mitglied" && (await schalterAn("klassen_puls", nutzer)) ? !(await pulsAusLesen(nutzer.id)) : null;
  const pulsBeta = await istBeta("klassen_puls");
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="daten" />
      <MeineDaten
        kiErteiltAm={ki.erteilt && ki.am ? ki.am.toISOString() : null}
        istAdmin={nutzer.rolle === "admin"}
        benutzername={nutzer.benutzername}
        nachKi={
          eltern && (
            <section className="panel sprung-ziel" id="eltern">
              <h2>{t.eltern}</h2>
              <ElternBereich start={eltern} />
            </section>
          )
        }
      />
      {lernenZeigen !== null && <LernenZeigen an={lernenZeigen} beta={lernenBeta} />}
      {pulsAn !== null && <KlassenPulsWahl an={pulsAn} beta={pulsBeta} />}
      <p className="leise klein">
        {t.mehr}
        <Link href="/datenschutz">{t.datenschutz}</Link>.
      </p>
    </div>
  );
}
