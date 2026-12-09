import "server-only";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { faecherLesen } from "@/lib/inhalte";
import { ART_KURZ, pruefungenLesen } from "@/lib/pruefungen";
import { datumKurz } from "@/lib/zeit";

/**
 * Suche über Fächer, Themen, Bereiche, Prüfungen und den Text aller Lernseiten.
 * Groß-/Kleinschreibung und Umlaute sind egal ("huckel" findet "Hückel").
 * Mehrere Wörter: alle müssen vorkommen.
 */

export type Treffer = {
  art: "Fach" | "Thema" | "Bereich" | "Prüfung";
  titel: string;
  unter: string;
  href: string;
};

export type TextTreffer = {
  titel: string;
  unter: string;
  href: string;
  /** Ausschnitt aus dem Text, aufgeteilt in normale und markierte Stücke */
  ausschnitt: { text: string; markiert: boolean }[];
  anzahl: number;
};

/** Ein Zeichen vereinfachen: klein, ohne Akzente, ß → ss */
function zeichenNormal(c: string): string {
  return c.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
}

/** Text vereinfachen und merken, welches vereinfachte Zeichen zu welchem Original gehört. */
function normalMitIndex(text: string): { n: string; ursprung: number[] } {
  let n = "";
  const ursprung: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const z = zeichenNormal(text[i]);
    for (let k = 0; k < z.length; k++) ursprung.push(i);
    n += z;
  }
  return { n, ursprung };
}

export const normal = (t: string) => normalMitIndex(t).n;

export function suchbegriffe(q: string): string[] {
  return [...new Set(normal(q).split(/[\s,;]+/).filter((w) => w.length >= 2))].slice(0, 6);
}

function passt(text: string, begriffe: string[]): boolean {
  const n = normal(text);
  return begriffe.every((b) => n.includes(b));
}

/** Ausschnitt um den ersten Treffer, mit markierten Suchbegriffen. */
function ausschnittBauen(text: string, begriffe: string[]): TextTreffer["ausschnitt"] {
  const { n, ursprung } = normalMitIndex(text);
  const erster = Math.min(...begriffe.map((b) => n.indexOf(b)).filter((i) => i >= 0));
  const mitte = ursprung[erster] ?? 0;
  const start = Math.max(0, text.lastIndexOf(" ", Math.max(0, mitte - 70)) + 1);
  const ende = Math.min(text.length, (text.indexOf(" ", mitte + 110) + 1 || text.length + 1) - 1);
  const stueck = text.slice(start, ende).replace(/\n/g, " · ");

  // Stellen der Suchbegriffe im Ausschnitt markieren
  const s = normalMitIndex(stueck);
  const markiert = new Array(stueck.length).fill(false);
  for (const b of begriffe) {
    let i = s.n.indexOf(b);
    while (i >= 0) {
      for (let k = i; k < i + b.length; k++) markiert[s.ursprung[k]] = true;
      i = s.n.indexOf(b, i + b.length);
    }
  }
  const teile: TextTreffer["ausschnitt"] = [];
  for (let i = 0; i < stueck.length; i++) {
    const letztes = teile[teile.length - 1];
    if (letztes && letztes.markiert === markiert[i]) letztes.text += stueck[i];
    else teile.push({ text: stueck[i], markiert: markiert[i] });
  }
  if (start > 0) teile.unshift({ text: "… ", markiert: false });
  if (ende < text.length) teile.push({ text: " …", markiert: false });
  return teile;
}

function vorkommen(text: string, begriffe: string[]): number {
  const n = normal(text);
  return begriffe.reduce((summe, b) => summe + (n.split(b).length - 1), 0);
}

/** mitText=false: nur Namen und Beschreibungen, ohne den Text der Lernseiten zu lesen (schnell, für die Sofort-Suche lib/sofort-suche.ts) */
export async function suchen(q: string, optionen: { auchUnsichtbare?: boolean; zugang?: (id: string) => boolean; kursIds?: Set<number> | null } = {}, { mitText = true } = {}) {
  const begriffe = suchbegriffe(q);
  const treffer: Treffer[] = [];
  const textTreffer: TextTreffer[] = [];
  if (begriffe.length === 0) return { begriffe, treffer, textTreffer };

  const faecher = await faecherLesen(optionen);
  for (const f of faecher) {
    if (passt(f.name, begriffe)) treffer.push({ art: "Fach", titel: f.name, unter: `${f.themen.length} Themen`, href: `/${f.slug}` });
    for (const t of f.themen) {
      if (passt(`${t.titel} ${t.beschreibung} ${f.name}`, begriffe)) {
        treffer.push({ art: "Thema", titel: t.titel, unter: f.name, href: `/${f.slug}/${t.slug}` });
      }
      for (const b of t.bereiche) {
        const href = `/${f.slug}/${t.slug}/${b.slug}`;
        if (passt(`${b.titel} ${b.beschreibung} ${t.titel}`, begriffe)) {
          treffer.push({ art: "Bereich", titel: b.titel, unter: `${f.name} · ${t.titel}`, href });
        }
        if (!mitText) continue;
        const text = await bereichTextLesen(b).catch(() => "");
        if (text && passt(text, begriffe)) {
          textTreffer.push({ titel: b.titel, unter: `${f.name} · ${t.titel}`, href, ausschnitt: ausschnittBauen(text, begriffe), anzahl: vorkommen(text, begriffe) });
        }
      }
    }
  }

  for (const p of await pruefungenLesen(optionen)) {
    if (passt(`${p.titel} ${p.art} ${ART_KURZ[p.art]} ${p.fachName} ${p.themen.map((t) => t.titel).join(" ")} ${p.notiz}`, begriffe)) {
      treffer.push({ art: "Prüfung", titel: `${p.titel}`, unter: `${p.fachName} · ${p.art} · ${datumKurz(p.datum)}`, href: `/pruefungen/${p.id}` });
    }
  }

  textTreffer.sort((a, b) => b.anzahl - a.anzahl);
  return { begriffe, treffer, textTreffer: textTreffer.slice(0, 25) };
}
