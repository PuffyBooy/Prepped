/**
 * Etappe 8 · Avatar-Baukasten: statt eines Fotos ein Sticker aus wenigen Bausteinen (Form, Farbe, Figur, Extra, Muster).
 * Kein Bild-Upload, nichts zu prüfen, lädt sofort. Gespeichert wird nur die kleine Liste in user.avatar (jsonb);
 * gezeichnet wird er als Inline-SVG von components/Avatar.tsx. Ohne Avatar: Initialen auf bildFarbe (wie bisher).
 *
 * Alle Listen sind fest – was nicht darin steht, wird beim Lesen verworfen (avatarLesen). Farben nur aus der App:
 * die Profilbild-Farben (lib/konto-bereiche.ts BILD_FARBEN) und die Flächenfarben des Sticker-Designs
 * (--sky, --peach, --lila, Papier, Tinte in lib/stile/checkliste.css).
 * Läuft im Browser und am Server.
 */
import { BILD_FARBEN } from "@/lib/konto-bereiche";

export const AVATAR_FORMEN = { rund: "Rund", sticker: "Sticker" } as const;

export const AVATAR_FARBEN = {
  ...BILD_FARBEN,
  himmel: { name: "Himmel", farbe: "#cfe6ff", text: "#111111" },
  pfirsich: { name: "Pfirsich", farbe: "#ffd9bf", text: "#111111" },
  flieder: { name: "Flieder", farbe: "#e3dcff", text: "#111111" },
  papier: { name: "Papier", farbe: "#ffffff", text: "#111111" },
  tinte: { name: "Tinte", farbe: "#111111", text: "#c6f432" },
} as const;

export const AVATAR_FIGUREN = {
  lachen: "Lachen",
  brav: "Eckig",
  katze: "Katze",
  geist: "Geist",
  baer: "Bär",
  stern: "Stern",
} as const;

export const AVATAR_EXTRAS = {
  keins: "Ohne",
  brille: "Brille",
  kappe: "Kappe",
  kopfhoerer: "Kopfhörer",
  dutt: "Dutt",
  krone: "Krone",
} as const;

export const AVATAR_MUSTER = {
  keins: "Ohne",
  punkte: "Punkte",
  streifen: "Streifen",
  karo: "Karo",
} as const;

export type AvatarForm = keyof typeof AVATAR_FORMEN;
export type AvatarFarbe = keyof typeof AVATAR_FARBEN;
export type AvatarFigur = keyof typeof AVATAR_FIGUREN;
export type AvatarExtra = keyof typeof AVATAR_EXTRAS;
export type AvatarMuster = keyof typeof AVATAR_MUSTER;

export type Avatar = { form: AvatarForm; farbe: AvatarFarbe; figur: AvatarFigur; extra: AvatarExtra; muster: AvatarMuster };

/** Die Bausteine in der Reihenfolge des Baukastens (Reiter) */
export const AVATAR_TEILE = {
  form: { name: "Form", werte: AVATAR_FORMEN },
  farbe: { name: "Farbe", werte: Object.fromEntries(Object.entries(AVATAR_FARBEN).map(([k, v]) => [k, v.name])) as Record<AvatarFarbe, string> },
  figur: { name: "Figur", werte: AVATAR_FIGUREN },
  extra: { name: "Extras", werte: AVATAR_EXTRAS },
  muster: { name: "Muster", werte: AVATAR_MUSTER },
} as const;
export type AvatarTeil = keyof typeof AVATAR_TEILE;
export const AVATAR_TEIL_LISTE = Object.keys(AVATAR_TEILE) as AvatarTeil[];

/** Startwert im Baukasten: Farbe wie das bisherige Profilbild */
export function avatarStart(bildFarbe?: string | null): Avatar {
  const farbe = bildFarbe && bildFarbe in AVATAR_FARBEN ? (bildFarbe as AvatarFarbe) : "limette";
  return { form: "rund", farbe, figur: "lachen", extra: "keins", muster: "keins" };
}

/** Avatar aus der Datenbank, einem Cookie oder einem Formular lesen – null, wenn etwas nicht aus den Listen ist */
export function avatarLesen(roh: unknown): Avatar | null {
  if (!roh || typeof roh !== "object") return null;
  const r = roh as Record<string, unknown>;
  const aus = <T extends string>(liste: Record<T, unknown>, wert: unknown): T | null =>
    typeof wert === "string" && Object.prototype.hasOwnProperty.call(liste, wert) ? (wert as T) : null;
  const form = aus(AVATAR_FORMEN, r.form);
  const farbe = aus(AVATAR_FARBEN, r.farbe);
  const figur = aus(AVATAR_FIGUREN, r.figur);
  const extra = aus(AVATAR_EXTRAS, r.extra ?? "keins");
  const muster = aus(AVATAR_MUSTER, r.muster ?? "keins");
  if (!form || !farbe || !figur || !extra || !muster) return null;
  return { form, farbe, figur, extra, muster };
}

/** Kurzbeschreibung für Screenreader: „Avatar: Katze mit Brille auf Rosa“ */
export function avatarText(a: Avatar): string {
  const extra = a.extra === "keins" ? "" : ` mit ${AVATAR_EXTRAS[a.extra]}`;
  return `Avatar: ${AVATAR_FIGUREN[a.figur]}${extra} auf ${AVATAR_FARBEN[a.farbe].name}`;
}

/** Was eine Person für die Anzeige braucht: Avatar (oder null) und die Initialen auf bildFarbe als Ersatz */
export type PersonBild = { avatar: Avatar | null; initialen: string; farbe: string | null };

/** Initialen (wie lib/konto-bereiche.ts initialen, aber ohne den Typ von dort zu brauchen) */
export function initialenVon(p: { vorname?: string | null; nachname?: string | null; benutzername?: string | null }): string {
  const v = (p.vorname ?? "").trim();
  const n = (p.nachname ?? "").trim();
  if (v && n) return (v[0] + n[0]).toUpperCase();
  if (v) return v.slice(0, 2).toUpperCase();
  return (p.benutzername ?? "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "?";
}

/** Aus einer Datenbank-Zeile (vorname, nachname, benutzername, avatar, bildFarbe) das Bild bauen */
export function personBild(p: { vorname?: string | null; nachname?: string | null; benutzername?: string | null; avatar?: unknown; bildFarbe?: string | null }, avatarAn = true): PersonBild {
  return { avatar: avatarAn ? avatarLesen(p.avatar) : null, initialen: initialenVon(p), farbe: p.bildFarbe ?? null };
}
