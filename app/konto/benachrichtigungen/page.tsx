import type { Metadata } from "next";
import { abmeldungenLesen, ERINNERUNG_ARTEN } from "@/lib/erinnerungen";
import { kalenderTokenLesen } from "@/lib/kalender";
import { seitenUrl } from "@/lib/mail";
import { schalterAn } from "@/lib/schalter";
import { umfragenAusLesen } from "@/lib/umfragen";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import Erinnerungen from "../Erinnerungen";
import KalenderAbo from "../KalenderAbo";
import UmfragenAus from "../UmfragenAus";
import { erinnerungsArten, kontoNutzer } from "../konto-daten";

export const metadata: Metadata = { title: "Benachrichtigungen – Mein Konto" };

export default async function BenachrichtigungenSeite() {
  const nutzer = await kontoNutzer();
  const abgemeldet = await abmeldungenLesen(nutzer.id);
  // beim „Als Nutzer ansehen“ den geheimen Kalender-Link der Person nicht zeigen
  const kalender = nutzer.ansichtVon ? null : await kalenderTokenLesen(nutzer.id);
  const kalenderUrl = kalender ? await seitenUrl(`/api/kalender/${kalender.token}.ics`) : null;
  // Aktives Feedback: „Keine kurzen Fragen mehr“ nur, wenn der Schalter „umfragen“ für die Person an ist (nicht in der Demo)
  const umfragenAus = !nutzer.demo && (await schalterAn("umfragen", nutzer)) ? await umfragenAusLesen(nutzer.id) : null;
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="benachrichtigungen" />
      <Erinnerungen arten={erinnerungsArten(nutzer).map((a) => ({ art: a, ...ERINNERUNG_ARTEN[a], an: !abgemeldet.has(a) }))} hatEmail={Boolean(nutzer.email)} />
      {!nutzer.ansichtVon && <KalenderAbo start={kalenderUrl} />}
      {umfragenAus !== null && <UmfragenAus aus={umfragenAus} />}
    </div>
  );
}
