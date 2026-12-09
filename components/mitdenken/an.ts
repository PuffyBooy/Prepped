"use client";
import { useSyncExternalStore } from "react";

/**
 * Schalter „mitdenken“ (lib/schalter.ts) im Browser: app/layout.tsx setzt <html data-mitdenken>, wenn er für die
 * Person an ist. Am Server und beim Hydrieren „aus“ (gleiches HTML), gleich danach der echte Wert.
 * Nur für Dinge, die erst nach einer Aktion erscheinen (Tipp-Angebot, „Warum falsch?“, Vorschau, „Gespeichert ✓“).
 */
export function mitdenkenAn(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.hasAttribute("data-mitdenken");
}

const nichts = () => () => {};

export function useMitdenken(): boolean {
  return useSyncExternalStore(nichts, mitdenkenAn, () => false);
}
