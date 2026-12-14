"use client";
import "./ueben.css";
import Link from "next/link";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { Vorschlag } from "@/lib/naechster-schritt";
import type { NaechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { bewegungAn } from "@/components/wow/bewegung";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Schalter „naechster_schritt“: genau EIN Vorschlag mit Knopf in einer Ergebniskarte (Regeln: lib/naechster-schritt.ts).
 * Kein Vorschlag → nichts. Der Knopf „Nochmal“ ruft `nochmal` auf bzw. führt zu dieser Adresse (neue Probeschularbeit).
 */
export function NaechsterSchritt({ vorschlag, nochmal }: { vorschlag: Vorschlag | null; nochmal?: (() => void) | string }) {
  const t = TEXTE[useSprache()].schritt;
  const bewegt = useBewegt();
  if (!vorschlag || (vorschlag.art === "nochmal" && !nochmal)) return null;
  let text: string;
  let knopf: ReactNode;
  if (vorschlag.art === "fehler") {
    text = t.fehler(vorschlag.fehler, vorschlag.minuten, vorschlag.training);
    knopf = (
      <Link href={vorschlag.href} className="knopf klein" data-test="schritt-knopf">
        {t.fehlerKnopf(vorschlag.training)}
      </Link>
    );
  } else if (vorschlag.art === "weiter") {
    text = vorschlag.ziel.art === "thema" ? t.thema(vorschlag.ziel.titel) : t.set(vorschlag.ziel.titel);
    knopf = (
      <Link href={vorschlag.ziel.href} className="knopf klein" data-test="schritt-knopf">
        {t.themaKnopf} →
      </Link>
    );
  } else {
    text = t.nochmal(vorschlag.neueZahlen);
    knopf =
      typeof nochmal === "string" ? (
        <Link href={nochmal} className="knopf klein" data-test="schritt-knopf">
          {t.nochmalKnopf(vorschlag.neueZahlen)}
        </Link>
      ) : (
        <button type="button" className="knopf klein" onClick={nochmal} data-test="schritt-knopf">
          {t.nochmalKnopf(vorschlag.neueZahlen)}
        </button>
      );
  }
  return (
    <div className="naechster-schritt" data-test="naechster-schritt" data-art={vorschlag.art} data-bewegt={bewegt ? "" : undefined}>
      <span className="naechster-schritt-text">
        <small>{t.kicker}</small>
        <span>{text}</span>
      </span>
      {knopf}
    </div>
  );
}

const nichts = () => () => {};
/** Einblenden erlaubt? Am Server und beim Hydrieren nein (gleiches HTML), gleich danach der echte Wert */
export function useBewegt() {
  return useSyncExternalStore(nichts, bewegungAn, () => false);
}

/* Lernseite (Quiz-Baustein): die Seite (Server) legt die Daten hier ab; ohne Rahmen (Übungssets, Vorschau …) nichts */
const Kontext = createContext<NaechsterSchrittDaten | null>(null);

export function NaechsterSchrittRahmen({ daten, children }: { daten: NaechsterSchrittDaten | null; children: ReactNode }) {
  return <Kontext.Provider value={daten}>{children}</Kontext.Provider>;
}

export function useNaechsterSchrittDaten() {
  return useContext(Kontext);
}
