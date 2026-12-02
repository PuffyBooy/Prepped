import type { Metadata } from "next";
import { abmeldungenLesen, ERINNERUNG_ARTEN } from "@/lib/erinnerungen";
import { kalenderTokenLesen } from "@/lib/kalender";
import { seitenUrl } from "@/lib/mail";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import Erinnerungen from "../Erinnerungen";
import KalenderAbo from "../KalenderAbo";
import { erinnerungsArten, kontoNutzer } from "../konto-daten";

export const metadata: Metadata = { title: "Benachrichtigungen – Mein Konto" };

export default async function BenachrichtigungenSeite() {
  const nutzer = await kontoNutzer();
  const abgemeldet = await abmeldungenLesen(nutzer.id);
  // beim „Als Nutzer ansehen“ den geheimen Kalender-Link der Person nicht zeigen
  const kalender = nutzer.ansichtVon ? null : await kalenderTokenLesen(nutzer.id);
  const kalenderUrl = kalender ? await seitenUrl(`/api/kalender/${kalender.token}.ics`) : null;
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="benachrichtigungen" />
      <Erinnerungen arten={erinnerungsArten(nutzer).map((a) => ({ art: a, ...ERINNERUNG_ARTEN[a], an: !abgemeldet.has(a) }))} hatEmail={Boolean(nutzer.email)} />
      {!nutzer.ansichtVon && <KalenderAbo start={kalenderUrl} />}
    </div>
  );
}
