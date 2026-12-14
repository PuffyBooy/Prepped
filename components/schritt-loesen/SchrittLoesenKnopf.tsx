"use client";

/**
 * Knopf „Schritt für Schritt lösen“ (Schalter „schritt_loesen“): führt zu /uebungen/schritte mit der Aufgabe.
 * Wiederverwendbar – entweder mit einem beliebigen Text-Auftrag (`aufgabe`, z. B. aus dem Fehlerheft) oder mit einer
 * Referenz auf eine Übung (`referenz`: Quelle „seite:45“/„set:12“, Baustein-Id, Nummer, bei Rechen-Aufgaben die
 * gesehenen Zahlen). Die Musterlösung kommt NIE in die Adresse; der Server lädt sie selbst (lib/schritt-loesen-server.ts).
 * Sichtbar nur, wenn der Schalter für die Person an ist: einmal pro Seite beim Server nachgefragt (schrittLoesenSichtbar),
 * vorher und bei „aus“ erscheint nichts.
 *
 * SchrittLoesenBeiAufgabe: die Variante für Übungs-Bausteine (components/bloecke) – nimmt die Quelle aus dem
 * UebungsKontext; ohne Quelle (Vorschau, Fehlerheft) und im Prüfungsmodus vor der Abgabe erscheint nichts.
 */
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { schrittLoesenSichtbar } from "@/app/uebungen/schritte/aktionen";
import { TEXTE } from "@/app/uebungen/schritte/texte";
import { useUebung } from "@/components/bloecke/uebung-kontext";
import { useSprache } from "@/components/SprachKontext";
import { schrittePfad, type SchrittReferenz } from "@/lib/schritt-loesen";

// Stand im Browser: einmal fragen, eine Minute merken (eine Lernseite hat oft viele Aufgaben)
let stand: { an: boolean; zeit: number } | null = null;
let laden: Promise<void> | null = null;
const hoerer = new Set<() => void>();

function abo(neu: () => void) {
  hoerer.add(neu);
  if ((!stand || Date.now() - stand.zeit > 60_000) && !laden) {
    laden = schrittLoesenSichtbar()
      .then((an) => {
        stand = { an, zeit: Date.now() };
      })
      .catch(() => {
        stand = { an: false, zeit: Date.now() };
      })
      .finally(() => {
        laden = null;
        hoerer.forEach((h) => h());
      });
  }
  return () => {
    hoerer.delete(neu);
  };
}

/** Ist „Schritt für Schritt lösen“ für die Person an? Am Server und vor der Antwort: nein. */
export function useSchrittLoesenAn(): boolean {
  return useSyncExternalStore(
    abo,
    () => stand?.an ?? false,
    () => false,
  );
}

export default function SchrittLoesenKnopf({ aufgabe, referenz, className }: { aufgabe?: string; referenz?: SchrittReferenz | null; className?: string }) {
  const an = useSchrittLoesenAn();
  const t = TEXTE[useSprache()];
  if (!an || (!referenz && !aufgabe?.trim())) return null;
  return (
    <Link href={schrittePfad({ aufgabe, referenz })} className={className ?? "knopf geist klein"} title={t.knopfTitel} data-test="schritt-loesen-knopf">
      ✍️ {t.knopf}
    </Link>
  );
}

/** An einer Aufgabe eines Übungs-Bausteins (Rechnen, Übungsaufgaben) */
export function SchrittLoesenBeiAufgabe({ blockId, nr, werte }: { blockId: string; nr: number; werte?: Record<string, number> }) {
  const { quelle, pruefung, abgegeben } = useUebung();
  const an = useSchrittLoesenAn();
  if (!an || !quelle || (pruefung && !abgegeben)) return null;
  return (
    <div className="bk-schritt-loesen" style={{ marginTop: 6 }}>
      <SchrittLoesenKnopf referenz={{ quelle, blockId, nr, werte }} />
    </div>
  );
}
