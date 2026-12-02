import type { Metadata } from "next";
import { tageslimitFuer } from "@/lib/einstellungen";
import { gruenderBis, planNach, plusAnzeige, zuweisungenVon } from "@/lib/plaene";
import { FUNKTIONEN, FUNKTIONS_LISTE, GRENZEN, GRENZEN_LISTE, type PlanQuelle } from "@/lib/plaene-katalog";
import { stapelDiesenMonat } from "@/lib/stoff-bau";
import { fragenHeute } from "@/lib/tutor";
import type { AktuellerNutzer } from "@/lib/session";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import Plan, { type PlanAnsicht } from "../Plan";
import { kontoNutzer, kontoPlan } from "../konto-daten";

export const metadata: Metadata = { title: "Plan und Codes – Mein Konto" };

const QUELLE_TEXT: Record<PlanQuelle, string> = { admin: "als Admin", zuweisung: "zugewiesen", gruppen_pass: "Gruppen-Pass", gruender: "Gründer-Vorteil", startphase: "Startphase", gratis: "Gratis-Plan" };

/** Etappe 3: Daten für Konto → Plan (lib/plaene.ts), dazu (Konto neu) der Verbrauch heute und diesen Monat */
async function planAnsicht(ich: AktuellerNutzer): Promise<PlanAnsicht> {
  const [stand, gratis] = await Promise.all([kontoPlan(ich), planNach("gratis")]);
  let quelle = stand.grund || QUELLE_TEXT[stand.quelle];
  if (stand.quelle === "zuweisung") {
    const [beste] = await zuweisungenVon(ich.id);
    if (beste) quelle = beste.z.grund === "code" ? "Einlösecode" : beste.z.zielArt === "schule" ? "über deine Schule" : beste.z.zielArt === "klasse" ? "über deine Klasse" : "vom Admin zugewiesen";
  }
  const admin = stand.quelle === "admin";
  const [fragen, limit, stapel] = admin ? [0, 0, 0] : await Promise.all([fragenHeute(ich.id), tageslimitFuer(ich.id), stapelDiesenMonat(ich.id)]);
  const gf = (gratis?.flags ?? {}) as Record<string, boolean>;
  return {
    name: stand.quelle === "startphase" ? "Plus (Startphase)" : stand.plan.name,
    quelle,
    bis: stand.bis,
    admin,
    startphase: { aktiv: stand.startphase.aktiv, bis: stand.startphase.bis, vorankuendigung: stand.startphase.vorankuendigung },
    gruender: stand.gruender,
    gruenderBis: stand.gruender ? gruenderBis(stand.startphase) : null,
    // „Was Plus kann“: alle Funktionen, die im Gratis-Plan aus sind
    funktionen: FUNKTIONS_LISTE.filter((f) => !gf[f]).map((f) => ({ schluessel: f, ...FUNKTIONEN[f], frei: stand.flags[f] })),
    grenzen: GRENZEN_LISTE.map((g) => ({ name: GRENZEN[g].name, einheit: GRENZEN[g].einheit, wert: stand.limits[g] })),
    verbrauch: admin
      ? []
      : [
          { name: "Tutor-Fragen heute", schon: fragen, von: limit },
          { name: "Hochlade-Stapel diesen Monat", schon: stapel, von: stand.limits.stapel_pro_monat },
        ],
  };
}

export default async function PlanSeite() {
  const nutzer = await kontoNutzer();
  const [plan, plus] = await Promise.all([planAnsicht(nutzer), plusAnzeige(nutzer)]);
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="plan" />
      <Plan plan={plan} plusTitel={plus.titel} nurAnsehen={Boolean(nutzer.ansichtVon) || Boolean(nutzer.demo)} />
      {plan.gruender && (
        <section className="konto-karte" id="gruender">
          <h2>Gründer-Abzeichen</h2>
          <p className="leise klein">Du warst in der Startphase dabei. Das Abzeichen bleibt für immer an deinem Profil.</p>
        </section>
      )}
    </div>
  );
}
