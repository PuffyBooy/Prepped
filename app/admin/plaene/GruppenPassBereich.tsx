import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import { GRUPPEN_PASS_MAX, GRUPPEN_PASS_MIN, gruppenMitPass, gruppenPassAbLesen } from "@/lib/gruppen-pass";
import GruppenPassFormular from "./GruppenPass";

/**
 * Admin → Pläne: Abschnitt „Gruppen-Pass“ (Etappe 5, lib/gruppen-pass.ts). Was der Pass kann, steht im Plan
 * „Gruppen-Pass“ oben; hier nur die Schwelle und wie viele Gruppen ihn gerade haben.
 */
export default async function GruppenPassBereich() {
  const [ab, anzahl] = await Promise.all([gruppenPassAbLesen(), gruppenMitPass()]);
  return (
    <section className="panel stapel" id="gruppen-pass">
      <h2>
        Gruppen-Pass <SchalterBeta schalter="einladungslinks" titel="Hinter dem Schalter „Einladungslinks und Gruppen-Pass“" />
      </h2>
      <p className="leise klein">
        Hat eine Gruppe (von Schüler:innen angelegt) mindestens so viele Mitglieder mit bestätigter E-Mail, gilt für alle in der Gruppe der Plan
        „Gruppen-Pass“ (oben bei den Plänen). Der Pass kommt und geht von selbst – nichts zuweisen. Wer für den{" "}
        <Link href="/admin/tester">Schalter „Einladungslinks und Gruppen-Pass“</Link> nicht freigeschaltet ist, bekommt ihn nicht.
      </p>
      <GruppenPassFormular ab={ab} min={GRUPPEN_PASS_MIN} max={GRUPPEN_PASS_MAX} />
      <p className="klein" id="gruppen-pass-anzahl">
        Gerade {anzahl === 1 ? "hat" : "haben"} <b>{anzahl}</b> {anzahl === 1 ? "Gruppe" : "Gruppen"} den Pass.
      </p>
    </section>
  );
}
