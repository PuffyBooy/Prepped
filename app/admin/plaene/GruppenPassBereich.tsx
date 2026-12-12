import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import { GRUPPEN_PASS_MAX, GRUPPEN_PASS_MIN, gruppenMitPass, gruppenPassAbLesen } from "@/lib/gruppen-pass";
import GruppenPassFormular from "./GruppenPass";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/**
 * Admin → Pläne: Abschnitt „Gruppen-Pass“ (Etappe 5, lib/gruppen-pass.ts). Was der Pass kann, steht im Plan
 * „Gruppen-Pass“ oben; hier nur die Schwelle und wie viele Gruppen ihn gerade haben.
 */
export default async function GruppenPassBereich() {
  const [ab, anzahl] = await Promise.all([gruppenPassAbLesen(), gruppenMitPass()]);
  const t = TEXTE[await spracheAktuell()];
  const [vorher, nachher] = t.passAnzahl(anzahl);
  return (
    <section className="panel stapel" id="gruppen-pass">
      <h2>
        {t.passTitel} <SchalterBeta schalter="einladungslinks" titel={t.passSchalterTitel} />
      </h2>
      <p className="leise klein">
        {t.passHilfe1} <Link href="/admin/tester">{t.passLink}</Link> {t.passHilfe2}
      </p>
      <GruppenPassFormular ab={ab} min={GRUPPEN_PASS_MIN} max={GRUPPEN_PASS_MAX} />
      <p className="klein" id="gruppen-pass-anzahl">
        {vorher}
        <b>{anzahl}</b>
        {nachher}
      </p>
    </section>
  );
}
