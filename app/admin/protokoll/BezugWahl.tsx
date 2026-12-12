"use client";
import { useRouter } from "next/navigation";
import NutzerSuche from "@/components/NutzerSuche";
import SchulWahl from "@/components/SchulWahl";
import { personSuchenAktion } from "../plaene/aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Protokoll nach Schule oder Person filtern: Suchfeld mit Vorschlägen (auch bei hunderten Schulen keine Riesenliste).
 * Nach der Wahl geht es zu /admin/protokoll?…&schule=<id> bzw. &person=<id>; die übrigen Filter bleiben.
 * `basis`: die aktuellen Filter als Query (ohne schule/person/seite).
 */
export default function BezugWahl({ basis, schuleGesetzt, personGesetzt }: { basis: string; schuleGesetzt: boolean; personGesetzt: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const geh = (k: "schule" | "person", v: string) => {
    const q = new URLSearchParams(basis);
    q.set(k, v);
    router.push(`/admin/protokoll?${q.toString()}`);
  };
  return (
    <div className="reihe protokoll-bezug" style={{ alignItems: "flex-start", gap: 12 }}>
      {!schuleGesetzt && (
        <div style={{ minWidth: 240, flex: "1 1 240px", maxWidth: 360 }} data-filter="schule">
          <span className="klein leise">{t.nurSchule}</span>
          {/* name ohne Bedeutung – die Wahl löst direkt den Sprung aus */}
          <SchulWahl name="schuleWahl" onWahl={(s) => s && geh("schule", String(s.id))} />
        </div>
      )}
      {!personGesetzt && (
        <div style={{ minWidth: 240, flex: "1 1 240px", maxWidth: 360 }} data-filter="person">
          <span className="klein leise">{t.nurPerson}</span>
          <NutzerSuche suchen={personSuchenAktion} art="schueler" knopf={t.filtern} platzhalter={t.personPlatz} onWaehle={(n) => geh("person", n.id)} />
        </div>
      )}
    </div>
  );
}
