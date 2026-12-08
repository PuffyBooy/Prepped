"use client";
import { UMFRAGE_EREIGNIS, type UmfrageStelle } from "@/lib/umfragen-stellen";

/**
 * Aktives Feedback im Browser: an einer Stelle fragen lassen. Ob wirklich eine Karte kommt, entscheidet der Server
 * (Schalter, „nicht nerven“, lib/umfragen.ts). Ohne UmfrageHost auf der Seite (Schalter aus) passiert einfach nichts.
 *
 *   umfrageAnfragen("uebung", { bezug: String(set.id), fach: "mathe", verzoegerung: 1200 })
 */
export type UmfrageAnfrage = { stelle: UmfrageStelle; bezug?: string; fach?: string; verzoegerung?: number };

export function umfrageAnfragen(stelle: UmfrageStelle, opt: Omit<UmfrageAnfrage, "stelle"> = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<UmfrageAnfrage>(UMFRAGE_EREIGNIS, { detail: { stelle, ...opt } }));
}

export async function umfragePost(daten: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch("/api/umfrage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) });
    if (!r.ok && r.status !== 400) return null;
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function umfrageAntwortSenden(d: { stelle: UmfrageStelle; wert: number; gruende?: string[]; text?: string; bezug?: string; fach?: string }) {
  return umfragePost({ aktion: "antworten", ...d, seite: window.location.pathname, breite: window.innerWidth });
}
