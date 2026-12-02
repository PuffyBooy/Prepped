import type { Metadata } from "next";
import { initialen } from "@/lib/konto-bereiche";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { kurzIdVon } from "@/lib/personenkarte";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import BildFarbeWahl from "../BildFarbeWahl";
import Kopieren from "../Kopieren";
import KontoSymbol from "../KontoSymbol";
import NameFormular from "../NameFormular";
import ProfilKopf from "../ProfilKopf";
import { bildFarbeVon, kontoKlassen, kontoNutzer, kontoPlan, kontoSchulen } from "../konto-daten";

export const metadata: Metadata = { title: "Profil – Mein Konto" };

export default async function ProfilSeite() {
  const nutzer = await kontoNutzer();
  const [farbe, plan, schulen, klassen, kurzId] = await Promise.all([bildFarbeVon(nutzer.id), kontoPlan(nutzer), kontoSchulen(nutzer.id), kontoKlassen(nutzer), kurzIdVon(nutzer.id)]);
  const haupt = schulen.find((s) => s.haupt) ?? schulen[0];
  const zeile = [haupt?.schule.name, klassen.map((k) => k.name).join(", ")].filter(Boolean).join(" · ");
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="profil" />
      <ProfilKopf nutzer={nutzer} farbe={farbe} gruender={plan.gruender} zeile={zeile} />
      <BildFarbeWahl start={farbe} initialen={initialen(nutzer)} nurAnsehen={Boolean(nutzer.ansichtVon)} />
      <div className="sprung-ziel" id="name">
        <NameFormular vorname={nutzer.vorname} nachname={nutzer.nachname} nummer={nutzer.nummer} />
      </div>
      <section className="konto-karte">
        <h2>Benutzername und Nummer</h2>
        <div className="konto-zeilen">
          <div className="konto-zeile">
            <span className="konto-sym-box">
              <KontoSymbol name="profil" />
            </span>
            <div className="konto-zeile-text">
              <b className="mono">@{nutzer.benutzername}</b>
              <span>Zum Anmelden. Bleibt fest, damit Klassenlisten stimmen.</span>
            </div>
          </div>
          <div className="konto-zeile" id="nummer">
            <span className="konto-sym-box mono">#</span>
            <div className="konto-zeile-text">
              <b className="mono">#{nutzer.nummer}</b>
              <span>Deine feste Nummer. Lehrkräfte finden dich damit beim Hinzufügen.</span>
            </div>
            <div className="konto-zeile-rechts">
              <Kopieren text={`#${nutzer.nummer}`} />
            </div>
          </div>
          {/* Etappe 8: öffentliche Kurz-ID (lib/kurz-id.ts) */}
          {kurzId && (
            <div className="konto-zeile" id="kurz-id">
              <span className="konto-sym-box mono">ID</span>
              <div className="konto-zeile-text">
                <b className="mono">Deine ID: {kurzIdAnzeigen("P", kurzId)}</b>
                <span>Damit findet dich der Support, ohne dass du Name oder Mail nennen musst.</span>
              </div>
              <div className="konto-zeile-rechts">
                <Kopieren text={kurzIdAnzeigen("P", kurzId)} />
              </div>
            </div>
          )}
        </div>
      </section>
      <section className="konto-karte" id="wer-sieht-was">
        <h2>Wer sieht was?</h2>
        <table className="konto-sicht">
          <thead>
            <tr>
              <th>Angabe</th>
              <th>Sichtbar für</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Benutzername, Nummer, Profilbild</td>
              <td>Leute in deinen Klassen und Gruppen</td>
            </tr>
            <tr>
              <td>Vor- und Nachname</td>
              <td>Lehrkräfte und der Admin</td>
            </tr>
            <tr>
              <td>E-Mail-Adresse</td>
              <td>Nur du und der Admin</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
