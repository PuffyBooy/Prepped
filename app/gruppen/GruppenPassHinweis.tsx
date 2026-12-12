import SchalterBeta from "@/components/SchalterBeta";
import { gruppenPassStand } from "@/lib/gruppen-pass";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/**
 * Kleiner Hinweis in einer Gruppe (Etappe 5, Schalter „einladungslinks“, lib/gruppen-pass.ts):
 * „Noch 3 Mitglieder bis zum Gruppen-Pass“ bzw. „Gruppen-Pass aktiv: Plus für alle“. Nur in Gruppen, nicht in Klassen.
 */
export default async function GruppenPassHinweis({ ich, klasseId }: { ich: AktuellerNutzer; klasseId: number }) {
  if (!(await schalterAn("einladungslinks", ich))) return null;
  const s = await gruppenPassStand(klasseId);
  if (!s) return null;
  const t = TEXTE[await spracheAktuell()].pass;
  return (
    <p className={`klein ${s.aktiv ? "meldung ok" : "leise"}`} id="gruppen-pass" data-aktiv={s.aktiv ? "ja" : "nein"} style={{ margin: 0 }}>
      {s.aktiv ? (
        <b>{t.aktiv}</b>
      ) : (
        t.noch(s.fehlen, s.ab)
      )}{" "}
      <SchalterBeta schalter="einladungslinks" titel={t.beta} />
    </p>
  );
}
