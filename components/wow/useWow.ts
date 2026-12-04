"use client";
import { useSyncExternalStore } from "react";
import { wowAn } from "./bewegung";

const nichts = () => () => {};

/**
 * Schalter „wow_momente“ im Client als Hook. Am Server und beim Hydrieren „aus“ (gleiches HTML wie am Server),
 * gleich danach der echte Wert von <html data-wow>. Nur für Dinge, die erst nach einer Aktion erscheinen
 * (z. B. Warten im Tutor) – was schon beim Laden sichtbar ist, schaltet besser per CSS um (.nur-wow / .ohne-wow).
 */
export function useWow(): boolean {
  return useSyncExternalStore(nichts, wowAn, () => false);
}
