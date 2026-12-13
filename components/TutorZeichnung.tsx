"use client";
/**
 * Zeichnungen des Tutors (lib/zeichnung.ts) im Chat: Funktionsgraph (derselbe Baustein wie auf Lernseiten, mit
 * Schiebereglern), Geometrie-Skizze und Diagramme. Geometrie und Diagramme zeichnet components/zeichnung/Zeichnungen.tsx
 * (dieselben Bausteine wie „geometrie“/„diagramm“ auf Lernseiten).
 */
import { Funktion } from "@/components/bloecke/Lernhilfen";
import { funktionAlsBlock, type Zeichnung } from "@/lib/zeichnung";
import { Diagramm, Geometrie } from "@/components/zeichnung/Zeichnungen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/tutor-texte";

export default function TutorZeichnung({ z }: { z: Zeichnung }) {
  const t = TEXTE[useSprache()].klein;
  if (z.typ === "funktion")
    return (
      <div className="tutor-karte tk-zeichnung">
        <Funktion b={funktionAlsBlock(z)} marken />
      </div>
    );
  return (
    <figure className="tutor-karte tk-zeichnung">
      {z.titel && <b className="tz-titel">{z.titel}</b>}
      {z.typ === "geometrie" && z.notiz && <div className="tz-notiz">{z.notiz}</div>}
      {z.typ === "geometrie" ? <Geometrie g={z} /> : <Diagramm d={z} />}
      {z.typ === "geometrie" && !z.massstabsgetreu && <figcaption className="leise klein">{t.skizze}</figcaption>}
    </figure>
  );
}
