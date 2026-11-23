/**
 * Zeitmarken in Transkripten und Video-Stellen: „12:34“ bzw. „1:02:03“ ↔ Sekunden.
 * Läuft im Browser und am Server.
 */

export function zeitText(sek: number) {
  const s = Math.max(0, Math.floor(sek));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** „12:34“, „1:02:03“ oder eine Zahl (Sekunden) → Sekunden; sonst null */
export function zeitLesen(wert: unknown): number | null {
  if (typeof wert === "number") return Number.isFinite(wert) && wert >= 0 ? Math.floor(wert) : null;
  if (typeof wert !== "string") return null;
  const m = /^\s*(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\s*$/.exec(wert);
  if (m) {
    const sek = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    return Number(m[3]) < 60 ? sek : null;
  }
  return /^\s*\d{1,6}\s*$/.test(wert) ? Number(wert) : null;
}

export type Abschnitt = { sek: number; text: string };

const ZEILE = /^\s*\[((?:\d{1,2}:)?\d{1,3}:\d{2})\]\s*(.*)$/;

/** Transkript „[12:34] Text“ → Abschnitte (Zeilen ohne Marke hängen am vorigen Abschnitt) */
export function abschnitteLesen(transkript: string | null | undefined): Abschnitt[] {
  const aus: Abschnitt[] = [];
  for (const zeile of (transkript ?? "").split("\n")) {
    const m = ZEILE.exec(zeile);
    const sek = m ? zeitLesen(m[1]) : null;
    if (m && sek !== null) aus.push({ sek, text: m[2].trim() });
    else if (aus.length && zeile.trim()) aus[aus.length - 1].text += " " + zeile.trim();
  }
  return aus;
}

/** Bis wohin gibt es Stellen? Länge des Videos, sonst letzte Zeitmarke + 2 Minuten (bei eingefügten Transkripten) */
export function letzteSekunde(transkript: string | null | undefined, dauerSek: number | null | undefined) {
  if (dauerSek && dauerSek > 0) return dauerSek;
  const a = abschnitteLesen(transkript);
  return a.length ? a[a.length - 1].sek + 120 : null;
}

/** „läuft“ länger als das = abgebrochen (z. B. Server neu gestartet) */
const VERALTET_MS = 3 * 60 * 60_000;

export type TranskriptStatus = "" | "wartet" | "laeuft" | "fertig" | "fehler";

/** Status für die Anzeige: hängengebliebene Aufträge gelten als Fehler */
export function transkriptStand(m: { transkriptStatus: string; transkriptAm: Date | null; transkriptFehler: string | null }): { status: TranskriptStatus; fehler: string | null } {
  const s = m.transkriptStatus as TranskriptStatus;
  if ((s === "wartet" || s === "laeuft") && (!m.transkriptAm || Date.now() - m.transkriptAm.getTime() > VERALTET_MS)) return { status: "fehler", fehler: "Abgebrochen (vielleicht wurde der Server neu gestartet)." };
  return { status: s, fehler: s === "fehler" ? m.transkriptFehler || "Unbekannter Fehler." : null };
}

