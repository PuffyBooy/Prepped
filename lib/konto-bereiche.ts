/**
 * Konto neu: Übersicht + 7 Bereiche (/konto/…). Hier stehen die Bereiche, die alten Sprungziele (/konto#plan …) und die
 * Farben fürs Profilbild – an einer Stelle, damit Menü, Übersicht, Weiterleitung und Tests dasselbe nehmen.
 * Ohne Server-Code: auch im Browser nutzbar.
 */

export type KontoBereich = {
  slug: string;
  titel: string;
  /** Untertitel oben auf der Bereichsseite */
  text: string;
  symbol: "profil" | "schule" | "plan" | "sicher" | "glocke" | "farbe" | "daten";
};

export const KONTO_BEREICHE: KontoBereich[] = [
  { slug: "profil", titel: "Profil", text: "So kennen dich andere in Prepped.", symbol: "profil" },
  { slug: "schule", titel: "Schule & Klassen", text: "Wo du lernst und in welchen Klassen und Gruppen du bist.", symbol: "schule" },
  { slug: "plan", titel: "Mitgliedschaft", text: "Dein Plan, was drin ist und was noch kommt.", symbol: "plan" },
  { slug: "sicherheit", titel: "Anmeldung & Sicherheit", text: "Wie du dich anmeldest und wie dein Konto geschützt ist.", symbol: "sicher" },
  { slug: "benachrichtigungen", titel: "Benachrichtigungen", text: "Wann Prepped dir eine Mail schickt, und dein Kalender.", symbol: "glocke" },
  { slug: "darstellung", titel: "Darstellung & Hilfe", text: "Hell oder dunkel, Tour und Hilfe.", symbol: "farbe" },
  { slug: "daten", titel: "Daten & Privatsphäre", text: "Was gespeichert ist und was du erlaubt hast.", symbol: "daten" },
];

/** Alte Sprungziele der langen Konto-Seite → neue Adresse (Links in alten Mails, Lesezeichen, andere Seiten) */
export const KONTO_ANKER: Record<string, string> = {
  einstellungen: "/konto/darstellung",
  name: "/konto/profil",
  profil: "/konto/profil",
  schulen: "/konto/schule#schulen",
  code: "/konto/schule#code",
  einladen: "/konto/schule#einladen",
  plan: "/konto/plan",
  mitgliedschaft: "/konto/plan",
  "e-mail": "/konto/sicherheit#e-mail",
  email: "/konto/sicherheit#e-mail",
  passwort: "/konto/sicherheit#passwort",
  passkeys: "/konto/sicherheit#passkeys",
  "zwei-faktor": "/konto/sicherheit#zwei-faktor",
  blockiert: "/konto/profil#blockiert",
  geraete: "/konto/sicherheit#geraete",
  erinnerungen: "/konto/benachrichtigungen#erinnerungen",
  kalender: "/konto/benachrichtigungen#kalender",
  "kurze-fragen": "/konto/benachrichtigungen#kurze-fragen",
  eltern: "/konto/daten#eltern",
  ki: "/konto/daten#ki",
  "meine-daten": "/konto/daten#meine-daten",
  loeschen: "/konto/daten#loeschen",
};

/** Farben fürs Profilbild (Initialen auf Farbe – bewusst kein Foto-Upload, sicherer für Kinder) */
export const BILD_FARBEN = {
  limette: { name: "Limette", farbe: "#c6f432", text: "#111111" },
  blau: { name: "Blau", farbe: "#2f5fd0", text: "#ffffff" },
  tuerkis: { name: "Türkis", farbe: "#1aa39a", text: "#ffffff" },
  lila: { name: "Lila", farbe: "#7c4dd6", text: "#ffffff" },
  rosa: { name: "Rosa", farbe: "#e0559a", text: "#ffffff" },
  orange: { name: "Orange", farbe: "#f08a24", text: "#111111" },
  grau: { name: "Grau", farbe: "#55554f", text: "#ffffff" },
} as const;
export type BildFarbe = keyof typeof BILD_FARBEN;
export const BILD_FARBEN_LISTE = Object.keys(BILD_FARBEN) as BildFarbe[];

export function bildFarbeOder(wert: string | null | undefined): BildFarbe {
  return wert && wert in BILD_FARBEN ? (wert as BildFarbe) : "limette";
}

/** Initialen fürs Profilbild: Vor- und Nachname, sonst die ersten zwei Zeichen des Benutzernamens */
export function initialen(p: { vorname: string; nachname: string; benutzername: string }) {
  const v = p.vorname.trim();
  const n = p.nachname.trim();
  if (v && n) return (v[0] + n[0]).toUpperCase();
  if (v) return v.slice(0, 2).toUpperCase();
  return p.benutzername.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "?";
}
