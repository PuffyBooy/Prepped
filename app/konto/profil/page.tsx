import type { Metadata } from "next";
import { initialen } from "@/lib/konto-bereiche";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { kurzIdVon } from "@/lib/personenkarte";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import BildFarbeWahl from "../BildFarbeWahl";
import AvatarBaukasten from "../AvatarBaukasten";
import BenutzernameAendern from "../BenutzernameAendern";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { umbenennenAb } from "@/lib/benutzername";
import { istBeta, schalterAn } from "@/lib/schalter";
import { meineBlockierten } from "@/lib/blockieren";
import Blockiert from "../Blockiert";
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import Kopieren from "../Kopieren";
import KontoSymbol from "../KontoSymbol";
import NameFormular from "../NameFormular";
import ProfilKopf from "../ProfilKopf";
import { bildFarbeVon, kontoAvatar, kontoKlassen, kontoNutzer, kontoPlan, kontoSchulen } from "../konto-daten";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.profil };
}

export default async function ProfilSeite() {
  const nutzer = await kontoNutzer();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].profil;
  const [farbe, plan, schulen, klassen, avatar, kurzId, [namensStand]] = await Promise.all([
    bildFarbeVon(nutzer.id),
    kontoPlan(nutzer),
    kontoSchulen(nutzer.id),
    kontoKlassen(nutzer),
    kontoAvatar(nutzer),
    kurzIdVon(nutzer.id),
    db.select({ geaendert: user.benutzernameGeaendertAm }).from(user).where(eq(user.id, nutzer.id)),
  ]);
  // Kinderschutz: Liste „Blockiert“ (Schalter „melden“; wer schon jemanden blockiert hat, sieht die Liste immer)
  const blockiert = await meineBlockierten(nutzer.id);
  const blockiertZeigen = blockiert.length > 0 || (await schalterAn("melden", nutzer));
  // Etappe 8: Umbenennen höchstens einmal in 30 Tagen (lib/benutzername.ts)
  const ab = umbenennenAb(namensStand?.geaendert);
  const haupt = schulen.find((s) => s.haupt) ?? schulen[0];
  const zeile = [haupt?.schule.name, klassen.map((k) => k.name).join(", ")].filter(Boolean).join(" · ");
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="profil" />
      <ProfilKopf nutzer={nutzer} farbe={farbe} gruender={plan.gruender} zeile={zeile} avatar={avatar.avatar} />
      {/* Etappe 8 (Schalter „avatar“): Avatar-Baukasten; die Initialen-Farbe bleibt für alle ohne Avatar */}
      {avatar.an && <AvatarBaukasten start={avatar.avatar} bildFarbe={farbe} nurAnsehen={Boolean(nutzer.ansichtVon || nutzer.demo)} beta={await istBeta("avatar")} />}
      <BildFarbeWahl start={farbe} initialen={initialen(nutzer)} nurAnsehen={Boolean(nutzer.ansichtVon)} />
      <div className="sprung-ziel" id="name">
        <NameFormular vorname={nutzer.vorname} nachname={nutzer.nachname} nummer={nutzer.nummer} />
      </div>
      <section className="konto-karte">
        <h2>{t.benutzerUndNummer}</h2>
        <div className="konto-zeilen">
          <div className="konto-zeile">
            <span className="konto-sym-box">
              <KontoSymbol name="profil" />
            </span>
            <div className="konto-zeile-text">
              <b className="mono">@{nutzer.benutzername}</b>
              <span>{t.benutzerText}</span>
            </div>
          </div>
          <div className="konto-zeile" id="benutzername">
            <BenutzernameAendern
              aktuell={nutzer.benutzername}
              gesperrtBis={ab ? ab.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: "Europe/Vienna", day: "numeric", month: "long", year: "numeric" }) : null}
              nurAnsehen={Boolean(nutzer.ansichtVon || nutzer.demo)}
            />
          </div>
          <div className="konto-zeile" id="nummer">
            <span className="konto-sym-box mono">#</span>
            <div className="konto-zeile-text">
              <b className="mono">#{nutzer.nummer}</b>
              <span>{t.nummerText}</span>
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
                <b className="mono">
                  {t.deineId}
                  {kurzIdAnzeigen("P", kurzId)}
                </b>
                <span>{t.idText}</span>
              </div>
              <div className="konto-zeile-rechts">
                <Kopieren text={kurzIdAnzeigen("P", kurzId)} />
              </div>
            </div>
          )}
        </div>
      </section>
      <details className="konto-karte" id="wer-sieht-was">
        <summary>
          <h2 style={{ display: "inline" }}>{t.werSiehtWas}</h2>
        </summary>
        <table className="konto-sicht">
          <thead>
            <tr>
              <th>{t.angabe}</th>
              <th>{t.sichtbarFuer}</th>
            </tr>
          </thead>
          <tbody>
            {[t.zeile1, t.zeile2, t.zeile3].map(([angabe, fuer]) => (
              <tr key={angabe}>
                <td>{angabe}</td>
                <td>{fuer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {blockiertZeigen && (
        <Blockiert liste={blockiert.map((b) => ({ ...b, seit: b.seit.toISOString() }))} nurAnsehen={Boolean(nutzer.ansichtVon || nutzer.demo)} />
      )}
    </div>
  );
}
