"use client";
import "./lehrer.css";
import Link from "next/link";
import { useSprache } from "@/components/SprachKontext";
import { useWeggeklickt } from "./weg";

/**
 * Ausbau interaktiv · „Klassen-Puls“ (Schalter „klassen_puls“, lib/klassen-puls.ts): eine ruhige Zeile
 * „12 aus deiner Klasse haben heute schon für Mathe geübt.“ – nur die Zahl, nie Namen. Für heute wegklickbar,
 * dauerhaft ausschalten unter Konto → Daten.
 */
const TEXTE = {
  de: {
    satz: (n: number, gruppe: boolean, fach: string) => `${n.toLocaleString("de-AT")} aus deiner ${gruppe ? "Gruppe" : "Klasse"} haben heute schon für ${fach} geübt.`,
    aus: "Ausschalten",
    weg: "Für heute ausblenden",
  },
  en: {
    satz: (n: number, gruppe: boolean, fach: string) => `${n.toLocaleString("en-GB")} people in your ${gruppe ? "group" : "class"} have already practised ${fach} today.`,
    aus: "Turn off",
    weg: "Hide for today",
  },
} as const;

export default function KlassenPuls({ anzahl, fach, gruppe, tag }: { anzahl: number; fach: string; gruppe: boolean; tag: string }) {
  const t = TEXTE[useSprache()];
  const [weg, wegklicken] = useWeggeklickt(`puls:${tag}`);
  if (weg) return null;
  return (
    <div className="klassen-puls" data-test="klassen-puls" role="note">
      <span className="live-punkt" aria-hidden />
      <p>
        {t.satz(anzahl, gruppe, fach)}{" "}
        <Link href="/konto/daten#klassen-puls" className="klein">
          {t.aus}
        </Link>
      </p>
      <button type="button" className="weg-knopf" aria-label={t.weg} title={t.weg} onClick={wegklicken}>
        ×
      </button>
    </div>
  );
}
