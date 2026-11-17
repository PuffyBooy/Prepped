"use client";
import { useCallback, useEffect, useRef } from "react";

/**
 * Bot-Schutz im Browser (Gegenstück zu lib/botschutz.ts): Aufgabe holen, Zahl n suchen, sodass
 * SHA-256(„salz:n“) mit genug Null-Bits beginnt. Läuft schon beim Öffnen des Formulars im Hintergrund,
 * in kleinen Häppchen, damit die Seite nicht hängt. Die eigentliche Prüfung macht der Server.
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Uint32Array(64);
const B = new Uint8Array(64);

/** Erstes 32-Bit-Wort von SHA-256 für kurze ASCII-Texte (≤ 55 Zeichen, ein Block) – genug, um Null-Bits zu zählen. */
function sha256Wort0(text: string): number {
  const n = text.length;
  B.fill(0);
  for (let i = 0; i < n; i++) B[i] = text.charCodeAt(i);
  B[n] = 0x80;
  const bits = n * 8;
  B[62] = (bits >>> 8) & 0xff;
  B[63] = bits & 0xff;
  for (let i = 0; i < 16; i++) W[i] = (B[i * 4] << 24) | (B[i * 4 + 1] << 16) | (B[i * 4 + 2] << 8) | B[i * 4 + 3];
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15], b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = 0x6a09e667, b = 0xbb67ae85, c = 0x3c6ef372, d = 0xa54ff53a, e = 0x510e527f, f = 0x9b05688c, g = 0x1f83d9ab, h = 0x5be0cd19;
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  return (0x6a09e667 + a) >>> 0;
}

/** Zahl suchen, deren Hash mit `bits` Null-Bits beginnt (bits ≤ 32). */
export async function loesen(aufgabe: string): Promise<string> {
  const [salz, bitsText] = aufgabe.split(".");
  const bits = Number(bitsText);
  const praefix = `${salz}:`;
  for (let n = 0; ; n++) {
    if (Math.clz32(sha256Wort0(praefix + n)) >= bits) return String(n);
    if (n % 4000 === 3999) await new Promise((r) => setTimeout(r, 0)); // Seite bleibt bedienbar
  }
}

type Geloest = { aufgabe: string; loesung: string; ablauf: number };

async function holenUndLoesen(): Promise<Geloest> {
  const r = await fetch("/api/botschutz", { cache: "no-store" });
  if (!r.ok) throw new Error("Bot-Schutz nicht erreichbar");
  const { aufgabe } = (await r.json()) as { aufgabe: string };
  return { aufgabe, loesung: await loesen(aufgabe), ablauf: Number(aufgabe.split(".")[2]) };
}

/**
 * Liefert eine Funktion, die eine gelöste Aufgabe zurückgibt (beim ersten Mal meist schon fertig).
 * Jede Aufgabe gilt nur einmal – danach wird gleich die nächste vorbereitet.
 */
export function useBotSchutz() {
  const naechste = useRef<Promise<Geloest> | null>(null);
  const vorbereiten = useCallback(() => {
    const p = holenUndLoesen();
    p.catch(() => {});
    naechste.current = p;
    return p;
  }, []);
  useEffect(() => {
    vorbereiten();
  }, [vorbereiten]);
  return useCallback(async () => {
    let l = await (naechste.current ?? vorbereiten()).catch(() => null);
    if (!l || l.ablauf - Date.now() < 60_000) l = await vorbereiten();
    vorbereiten();
    return { aufgabe: l.aufgabe, loesung: l.loesung };
  }, [vorbereiten]);
}
