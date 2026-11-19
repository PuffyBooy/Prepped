import Link from "next/link";
import RechtlichesFormular from "../einstellungen/RechtlichesFormular";
import { betreiberLesen, fehlendeAngaben, HOSTING_VORSCHLAG, STANDARD_BLATTLINIE } from "@/lib/rechtliches";
import { adminPflicht } from "@/lib/session";

export const metadata = { title: "Impressum & Datenschutz" };

export default async function RechtlichesSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [fehlt, betreiber] = await Promise.all([fehlendeAngaben(), betreiberLesen()]);
  return (
    <div className="stapel">
      {fehlt.length > 0 && (
        <p className="meldung fehler">
          Es fehlen noch: <b>{fehlt.join(", ")}</b>. Bis dahin zeigen <Link href="/impressum">Impressum</Link> und{" "}
          <Link href="/datenschutz">Datenschutzerklärung</Link> einen Platzhalter.
        </p>
      )}
      <RechtlichesFormular werte={betreiber} hostingVorschlag={HOSTING_VORSCHLAG} blattlinieVorschlag={STANDARD_BLATTLINIE} />
    </div>
  );
}
