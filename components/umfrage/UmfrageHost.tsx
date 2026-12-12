"use client";
import { useEffect, useId, useRef, useState } from "react";
import UmfrageNachfrage from "@/components/umfrage/UmfrageNachfrage";
import { umfrageAntwortSenden, umfragePost, type UmfrageAnfrage } from "@/components/umfrage/umfrage-client";
import { UMFRAGE_EREIGNIS, type UmfrageStelle } from "@/lib/umfragen-stellen";
import { useSprache } from "@/components/SprachKontext";
import { gesichter, stelleText, TEXTE } from "@/components/umfrage/texte";

const EMPFEHLUNG_GEPRUEFT = "prepped-umfrage-empfehlung";
const EMPFEHLUNG_NACH_MS = 25_000;

type Offen = { stelle: UmfrageStelle; bezug: string; fach: string; freitext: boolean };

/**
 * Aktives Feedback (lib/umfragen.ts): die kleine Karte „Wie war das?“ unten rechts (am Handy über der Leiste).
 * Steht im Root-Layout, wenn der Schalter „umfragen“ für die Person an ist. Stellen rufen umfrageAnfragen() auf
 * (components/umfrage/umfrage-client.ts); der Server entscheidet, ob gefragt wird. Kein Vollbild, kein Fokus-Klau:
 * die Karte ist ein role="dialog" ohne aria-modal, Esc oder X schließt (zählt als „weggeklickt“).
 * Dazu einmal pro Browser-Sitzung nach 25 Sekunden die Frage nach dem Weiterempfehlen (Server prüft „ab 14 Tagen“).
 */
export default function UmfrageHost() {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const [offen, setOffen] = useState<Offen | null>(null);
  const [schritt, setSchritt] = useState<"frage" | "nachfrage" | "danke">("frage");
  const [wert, setWert] = useState<number | null>(null);
  const besetzt = useRef(false);
  const titelId = useId();

  useEffect(() => {
    async function fragen(a: UmfrageAnfrage) {
      if (besetzt.current) return;
      besetzt.current = true;
      if (a.verzoegerung) await new Promise((r) => setTimeout(r, a.verzoegerung));
      const r = await umfragePost({ aktion: "fragen", stelle: a.stelle, bezug: a.bezug ?? "" });
      if (r?.zeigen) {
        setOffen({ stelle: a.stelle, bezug: a.bezug ?? "", fach: a.fach ?? "", freitext: Boolean(r.freitext) });
        setSchritt("frage");
        setWert(null);
      } else besetzt.current = false;
    }
    const hoeren = (e: Event) => void fragen((e as CustomEvent<UmfrageAnfrage>).detail);
    window.addEventListener(UMFRAGE_EREIGNIS, hoeren);
    let uhr: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!sessionStorage.getItem(EMPFEHLUNG_GEPRUEFT)) {
        uhr = setTimeout(() => {
          try {
            sessionStorage.setItem(EMPFEHLUNG_GEPRUEFT, "1");
          } catch {}
          void fragen({ stelle: "empfehlung" });
        }, EMPFEHLUNG_NACH_MS);
      }
    } catch {}
    return () => {
      window.removeEventListener(UMFRAGE_EREIGNIS, hoeren);
      if (uhr) clearTimeout(uhr);
    };
  }, []);

  function zu(weg: boolean) {
    if (offen && weg && schritt === "frage") void umfragePost({ aktion: "weg", stelle: offen.stelle });
    setOffen(null);
    besetzt.current = false;
  }

  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => e.key === "Escape" && zu(true);
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  useEffect(() => {
    if (schritt !== "danke") return;
    const t = setTimeout(() => zu(false), 2200);
    return () => clearTimeout(t);
  });

  if (!offen) return null;
  const info = stelleText(offen.stelle, sprache);

  function waehlen(w: number) {
    if (!offen) return;
    setWert(w);
    void umfrageAntwortSenden({ stelle: offen.stelle, wert: w, bezug: offen.bezug, fach: offen.fach });
    setSchritt("nachfrage");
  }

  function nachfrageFertig(zusatz: { gruende: string[]; text: string } | null) {
    if (offen && wert !== null && zusatz) void umfrageAntwortSenden({ stelle: offen.stelle, wert, bezug: offen.bezug, fach: offen.fach, ...zusatz });
    setSchritt("danke");
  }

  return (
    <div className="umfrage-karte" role="dialog" aria-labelledby={titelId} data-stelle={offen.stelle}>
      <div className="umfrage-kopf">
        <p id={titelId} className="umfrage-frage">
          {schritt === "danke" ? t.dankeSehr : info.frage}
        </p>
        {schritt !== "danke" && (
          <button type="button" className="umfrage-zu" aria-label={t.schliessen} onClick={() => zu(true)}>
            ×
          </button>
        )}
      </div>
      {schritt === "frage" && info.art === "gesichter" && (
        <div className="umfrage-gesichter" role="group" aria-label={info.frage}>
          {gesichter(sprache).map((g) => (
            <button key={g.wert} type="button" className="umfrage-gesicht" aria-label={g.text} title={g.text} onClick={() => waehlen(g.wert)}>
              <span aria-hidden="true">{g.zeichen}</span>
            </button>
          ))}
        </div>
      )}
      {schritt === "frage" && info.art === "skala" && (
        <div className="umfrage-skala-rahmen">
          <div className="umfrage-skala" role="group" aria-label={info.frage}>
            {Array.from({ length: 11 }, (_, i) => (
              <button key={i} type="button" className="umfrage-zahl" onClick={() => waehlen(i)}>
                {i}
              </button>
            ))}
          </div>
          <div className="umfrage-skala-ende" aria-hidden="true">
            <span>{t.garNicht}</span>
            <span>{t.sehrGern}</span>
          </div>
        </div>
      )}
      {schritt === "nachfrage" && wert !== null && <UmfrageNachfrage stelle={offen.stelle} wert={wert} freitext={offen.freitext} onFertig={nachfrageFertig} />}
    </div>
  );
}
