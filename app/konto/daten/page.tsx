import type { Metadata } from "next";
import Link from "next/link";
import ElternBereich from "@/components/ElternBereich";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, elternPflichtAn } from "@/lib/eltern";
import { istBeta, schalterAn } from "@/lib/schalter";
import { lernenZeigenLesen } from "@/lib/wer-lernt-was";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import LernenZeigen from "../LernenZeigen";
import MeineDaten from "../MeineDaten";
import { kontoNutzer } from "../konto-daten";

export const metadata: Metadata = { title: "Daten und Privatsphäre – Mein Konto" };

export default async function DatenSeite() {
  const nutzer = await kontoNutzer();
  const [ki, elternAn] = await Promise.all([kiEinwilligungLesen(nutzer.id), elternPflichtAn(nutzer)]);
  // Etappe 4: Alter und Eltern (nur Schüler:innen, wenn der Schalter „eltern_zustimmung“ für sie an ist)
  const eltern = elternAn ? await elternAnzeige(nutzer.id) : null;
  // Etappe 5: „In meinen Gruppen zeigen, was ich lerne“ (Schalter „wer_lernt_was“)
  const lernenZeigen = (await schalterAn("wer_lernt_was", nutzer)) ? await lernenZeigenLesen(nutzer.id) : null;
  const lernenBeta = await istBeta("wer_lernt_was");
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
              <h2>Alter und Eltern</h2>
              <ElternBereich start={eltern} />
            </section>
          )
        }
      />
      {lernenZeigen !== null && <LernenZeigen an={lernenZeigen} beta={lernenBeta} />}
      <p className="leise klein">
        Mehr dazu in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
      </p>
    </div>
  );
}
