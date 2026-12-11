import type { RatgeberArtikel } from "@/lib/ratgeber/typ";
import { SPRACHEN, STANDARD_SPRACHE, type Sprache } from "@/lib/sprache";
import { TEXTE } from "./texte";

/**
 * Kleine Text-Helfer für den Ratgeber (ohne Markdown-Paket): In den Artikeln (lib/ratgeber/artikel, lib/ratgeber/en) ist nur **fett**
 * erlaubt, alles andere ist reiner Text.
 */
const FETT = /\*\*(.+?)\*\*/g;

/** Text mit **fett** als React-Knoten (<strong>) */
export function Fett({ text }: { text: string }) {
  const teile = text.split(FETT);
  // split mit Klammer-Gruppe: gerade Stellen = normaler Text, ungerade = fett
  return <>{teile.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}</>;
}

/** Text ohne die Sternchen (für JSON-LD und Meta-Angaben) */
export function ohneFett(text: string) {
  return text.replace(FETT, "$1");
}

const FAECHER: Record<string, string> = {
  mathematik: "Mathematik",
  englisch: "Englisch",
  deutsch: "Deutsch",
  latein: "Latein",
  franzoesisch: "Französisch",
  biologie: "Biologie",
};

/** Thema des Artikels: bei Fach-Seiten das Fach, sonst der Suchbegriff vorne im Titel („Schularbeit vorbereiten“) */
export function thema(a: RatgeberArtikel) {
  return (a.art === "fach" && FAECHER[a.slug]) || a.titel.split(/[:?]/)[0].trim();
}

/** Kurzes Etikett für Karten und Kopf: „Mathematik“ bzw. „Lern-Tipp“ (Englisch: „Study tip“) */
export function etikett(a: RatgeberArtikel, sprache: Sprache = STANDARD_SPRACHE) {
  return a.art === "fach" ? (FAECHER[a.slug] ?? "Fach") : TEXTE[sprache].lernTipp;
}

/** „11. Dezember 2026“ aus JJJJ-MM-TT (österreichisch: Jänner; Englisch: „11 December 2026“) */
export function datumLang(iso: string, sprache: Sprache = STANDARD_SPRACHE) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(SPRACHEN[sprache].intl, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Vienna" });
}

/** ungefähre Lesezeit in Minuten (200 Wörter pro Minute) */
export function lesezeit(a: RatgeberArtikel) {
  const text = [a.kurz, ...a.abschnitte.flatMap((s) => [s.h2, ...s.absaetze, ...(s.liste ?? [])]), ...a.fragen.flatMap((q) => [q.f, q.a])].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).length / 200));
}

/** Anker für eine Zwischenüberschrift: „Tag 7 bis 4: Lücken finden“ → „tag-7-bis-4-luecken-finden“ */
export function anker(h2: string) {
  return h2
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}
