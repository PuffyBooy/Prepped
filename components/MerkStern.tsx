"use client";
import { useSyncExternalStore } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/app/merkzettel/texte";

/**
 * Merkzettel: ⭐ bei Themen und Bereichen. Gespeichert wird nur in diesem Browser (localStorage),
 * nichts geht an den Server. Die Liste steht unter /merkzettel.
 */
export type MerkEintrag = { id: string; titel: string; unter: string; href: string; zeit: number; notiz?: string };

const SCHLUESSEL = "ace-it-merkzettel";
const EREIGNIS = "ace-it-merkzettel";

export function merkzettelLesen(): MerkEintrag[] {
  try {
    const v = JSON.parse(localStorage.getItem(SCHLUESSEL) || "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.href === "string") : [];
  } catch {
    return [];
  }
}

export function merkzettelSchreiben(liste: MerkEintrag[]) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(liste.slice(0, 300)));
  } catch {
    /* privates Fenster: dann eben ohne Merkzettel */
  }
  window.dispatchEvent(new Event(EREIGNIS));
}

/** Für useSyncExternalStore: neu lesen, wenn sich der Merkzettel (auch in einem anderen Tab) ändert. */
export function merkzettelAbonnieren(neu: () => void) {
  window.addEventListener(EREIGNIS, neu);
  window.addEventListener("storage", neu);
  return () => {
    window.removeEventListener(EREIGNIS, neu);
    window.removeEventListener("storage", neu);
  };
}
const roh = () => {
  try {
    return localStorage.getItem(SCHLUESSEL) ?? "[]";
  } catch {
    return "[]";
  }
};
export function useMerkzettelRoh() {
  return useSyncExternalStore(merkzettelAbonnieren, roh, () => "[]");
}

export default function MerkStern({ eintrag, klein = false }: { eintrag: Omit<MerkEintrag, "zeit">; klein?: boolean }) {
  const r = useMerkzettelRoh();
  const t = TEXTE[useSprache()];
  const gemerkt = r.includes(`"id":${JSON.stringify(eintrag.id)}`);
  function umschalten() {
    const liste = merkzettelLesen();
    merkzettelSchreiben(gemerkt ? liste.filter((x) => x.id !== eintrag.id) : [{ ...eintrag, zeit: Date.now() }, ...liste]);
  }
  return (
    <button
      type="button"
      className={`merk-stern${klein ? " klein" : ""}${gemerkt ? " an" : ""}`}
      onClick={umschalten}
      aria-pressed={gemerkt}
      title={gemerkt ? t.wegnehmen : t.drauf}
    >
      {gemerkt ? "★" : "☆"}
      <span className="ausblenden-mobil">{gemerkt ? t.gemerkt : t.merken}</span>
    </button>
  );
}
