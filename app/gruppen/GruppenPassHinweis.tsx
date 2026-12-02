import SchalterBeta from "@/components/SchalterBeta";
import { gruppenPassStand } from "@/lib/gruppen-pass";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Kleiner Hinweis in einer Gruppe (Etappe 5, Schalter „einladungslinks“, lib/gruppen-pass.ts):
 * „Noch 3 Mitglieder bis zum Gruppen-Pass“ bzw. „Gruppen-Pass aktiv: Plus für alle“. Nur in Gruppen, nicht in Klassen.
 */
export default async function GruppenPassHinweis({ ich, klasseId }: { ich: AktuellerNutzer; klasseId: number }) {
  if (!(await schalterAn("einladungslinks", ich))) return null;
  const s = await gruppenPassStand(klasseId);
  if (!s) return null;
  return (
    <p className={`klein ${s.aktiv ? "meldung ok" : "leise"}`} id="gruppen-pass" data-aktiv={s.aktiv ? "ja" : "nein"} style={{ margin: 0 }}>
      {s.aktiv ? (
        <b>Gruppen-Pass aktiv: Plus für alle</b>
      ) : (
        <>
          Noch <b>{s.fehlen}</b> {s.fehlen === 1 ? "Mitglied" : "Mitglieder"} bis zum Gruppen-Pass (Plus für alle in der Gruppe ab {s.ab} Mitgliedern mit
          bestätigter E-Mail).
        </>
      )}{" "}
      <SchalterBeta schalter="einladungslinks" titel="Neue Funktion, noch nicht für alle" />
    </p>
  );
}
