import Link from "next/link";
import RechtlichesFormular from "../einstellungen/RechtlichesFormular";
import { betreiberLesen, fehlendeAngaben, HOSTING_VORSCHLAG, KI_EU_WEG, STANDARD_BLATTLINIE } from "@/lib/rechtliches";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].titel };
}

export default async function RechtlichesSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [fehlt, betreiber] = await Promise.all([fehlendeAngaben(), betreiberLesen()]);
  return (
    <div className="stapel">
      {fehlt.length > 0 && (
        <p className="meldung fehler">
          {t.esFehlen} <b>{fehlt.map((f) => t.angaben[f] ?? f).join(", ")}</b>
          {t.bisDahin} <Link href="/impressum">{t.impressum}</Link> {t.und}{" "}
          <Link href="/datenschutz">{t.datenschutz}</Link> {t.platzhalter}
        </p>
      )}
      <RechtlichesFormular werte={betreiber} hostingVorschlag={HOSTING_VORSCHLAG} blattlinieVorschlag={STANDARD_BLATTLINIE} kiEuMoeglich={KI_EU_WEG} />
    </div>
  );
}
