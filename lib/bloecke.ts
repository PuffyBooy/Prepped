import { z } from "zod";

/**
 * Bausteine einer Lernseite (Baukasten). Eine Seite ist eine Liste von Blöcken.
 * Texte sind Markdown mit Formeln ($a^2$ bzw. $$…$$). Diese Datei läuft im Browser (Editor) und am Server.
 */

export const KASTEN_ARTEN = ["merke", "info", "beispiel", "tipp", "achtung"] as const;
export const KASTEN_NAME: Record<(typeof KASTEN_ARTEN)[number], string> = {
  merke: "Merke",
  info: "Info",
  beispiel: "Beispiel",
  tipp: "Tipp",
  achtung: "Achtung",
};

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

const karte = z.object({ vorne: md, hinten: md });
const frage = z.object({
  frage: md,
  antworten: z.array(z.string().max(2000)).max(10),
  richtig: z.number().int().min(0),
  erklaerung: md,
});
const aufgabe = z.object({ frage: md, loesung: md });

export const blockSchema = z.discriminatedUnion("typ", [
  z.object({ id, typ: z.literal("ueberschrift"), text: kurz }),
  z.object({ id, typ: z.literal("text"), md }),
  z.object({ id, typ: z.literal("kasten"), art: z.enum(KASTEN_ARTEN), titel: kurz, md }),
  z.object({ id, typ: z.literal("lernkarten"), titel: kurz, karten: z.array(karte).max(300) }),
  z.object({ id, typ: z.literal("quiz"), titel: kurz, fragen: z.array(frage).max(100) }),
  z.object({ id, typ: z.literal("aufgaben"), titel: kurz, aufgaben: z.array(aufgabe).max(100) }),
  z.object({ id, typ: z.literal("bild"), materialId: z.number().int().positive(), beschriftung: kurz }),
  z.object({ id, typ: z.literal("video"), materialId: z.number().int().positive().nullable(), url: z.string().max(500), titel: kurz }),
  z.object({ id, typ: z.literal("datei"), materialId: z.number().int().positive(), titel: kurz }),
  z.object({ id, typ: z.literal("link"), url: z.string().max(1000), titel: kurz, text: kurz }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockTyp = Block["typ"];
export const bloeckeSchema = z.array(blockSchema).max(400);

export const BLOCK_TYPEN: { typ: BlockTyp; name: string; hilfe: string }[] = [
  { typ: "ueberschrift", name: "Überschrift", hilfe: "gliedert die Seite" },
  { typ: "text", name: "Text", hilfe: "Absätze, Listen, Tabellen, Formeln" },
  { typ: "kasten", name: "Kasten", hilfe: "Merke, Beispiel, Tipp, Achtung" },
  { typ: "lernkarten", name: "Lernkarten", hilfe: "Vorderseite/Rückseite zum Umdrehen" },
  { typ: "quiz", name: "Quiz", hilfe: "Auswahlfragen mit Auflösung" },
  { typ: "aufgaben", name: "Übungsaufgaben", hilfe: "Aufgaben mit aufklappbarer Lösung" },
  { typ: "bild", name: "Bild", hilfe: "Foto oder Grafik aus dem Material" },
  { typ: "video", name: "Video", hilfe: "hochgeladenes Video oder YouTube/Vimeo" },
  { typ: "datei", name: "Datei zum Herunterladen", hilfe: "PDF, Word, GoodNotes …" },
  { typ: "link", name: "Link", hilfe: "Webseite, GoodNotes-Freigabe, GeoGebra, Cloud-Ordner …" },
];

export function neueId() {
  return Math.random().toString(36).slice(2, 10);
}

/** Leerer Block eines Typs (für den Editor) */
export function leererBlock(typ: BlockTyp, materialId?: number): Block {
  const b = { id: neueId() };
  switch (typ) {
    case "ueberschrift":
      return { ...b, typ, text: "" };
    case "text":
      return { ...b, typ, md: "" };
    case "kasten":
      return { ...b, typ, art: "merke", titel: "", md: "" };
    case "lernkarten":
      return { ...b, typ, titel: "", karten: [{ vorne: "", hinten: "" }] };
    case "quiz":
      return { ...b, typ, titel: "", fragen: [{ frage: "", antworten: ["", ""], richtig: 0, erklaerung: "" }] };
    case "aufgaben":
      return { ...b, typ, titel: "", aufgaben: [{ frage: "", loesung: "" }] };
    case "bild":
      return { ...b, typ, materialId: materialId ?? 0, beschriftung: "" };
    case "video":
      return { ...b, typ, materialId: materialId ?? null, url: "", titel: "" };
    case "datei":
      return { ...b, typ, materialId: materialId ?? 0, titel: "" };
    case "link":
      return { ...b, typ, url: "", titel: "", text: "" };
  }
}

/** Alle Material-ids, die eine Seite verwendet */
export function verwendeteMaterialien(bloecke: Block[]): number[] {
  const ids = new Set<number>();
  for (const b of bloecke) if ((b.typ === "bild" || b.typ === "video" || b.typ === "datei") && b.materialId) ids.add(b.materialId);
  return [...ids];
}

/** Lesbarer Text einer Seite (für den KI-Tutor, die Suche und als Vorlage für KI-Änderungen) */
export function bloeckeZuText(bloecke: Block[]): string {
  const teile: string[] = [];
  for (const b of bloecke) {
    switch (b.typ) {
      case "ueberschrift":
        teile.push(`## ${b.text}`);
        break;
      case "text":
        teile.push(b.md);
        break;
      case "kasten":
        teile.push(`${KASTEN_NAME[b.art]}${b.titel ? `: ${b.titel}` : ""}\n${b.md}`);
        break;
      case "lernkarten":
        teile.push(`Lernkarten${b.titel ? `: ${b.titel}` : ""}\n` + b.karten.map((k) => `- ${k.vorne} → ${k.hinten}`).join("\n"));
        break;
      case "quiz":
        teile.push(
          `Quiz${b.titel ? `: ${b.titel}` : ""}\n` +
            b.fragen
              .map((f, i) => `${i + 1}. ${f.frage}\n${f.antworten.map((a, j) => `   ${j === f.richtig ? "(richtig) " : ""}${a}`).join("\n")}${f.erklaerung ? `\n   Erklärung: ${f.erklaerung}` : ""}`)
              .join("\n"),
        );
        break;
      case "aufgaben":
        teile.push(`Übungen${b.titel ? `: ${b.titel}` : ""}\n` + b.aufgaben.map((a, i) => `${i + 1}. ${a.frage}\n   Lösung: ${a.loesung}`).join("\n"));
        break;
      case "bild":
        if (b.beschriftung) teile.push(`[Bild: ${b.beschriftung}]`);
        break;
      case "video":
        if (b.titel) teile.push(`[Video: ${b.titel}]`);
        break;
      case "datei":
        if (b.titel) teile.push(`[Datei: ${b.titel}]`);
        break;
      case "link":
        teile.push(`[Link: ${b.titel || b.url}${b.text ? ` – ${b.text}` : ""}]`);
        break;
    }
  }
  return teile.filter((t) => t.trim()).join("\n\n");
}

/* ------------------------------------------------------------------ */
/* Video-Links (YouTube, Vimeo): werden erst nach einem Klick geladen  */
/* ------------------------------------------------------------------ */

export type VideoLink = { anbieter: "youtube" | "vimeo"; einbettung: string; link: string };

export function videoLinkLesen(url: string): VideoLink | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let yt: string | null = null;
  if (host === "youtu.be") yt = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") yt = u.searchParams.get("v");
    else {
      const m = /^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(u.pathname);
      yt = m ? m[1] : null;
    }
  }
  if (yt && /^[A-Za-z0-9_-]{6,20}$/.test(yt)) {
    return { anbieter: "youtube", einbettung: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`, link: `https://www.youtube.com/watch?v=${yt}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = /(?:^|\/)(\d{5,12})(?:$|[/?#])/.exec(u.pathname);
    if (m) return { anbieter: "vimeo", einbettung: `https://player.vimeo.com/video/${m[1]}?dnt=1`, link: `https://vimeo.com/${m[1]}` };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Andere Links (Webseiten, GoodNotes-Freigaben, GeoGebra …)           */
/* ------------------------------------------------------------------ */

const BEKANNT: [RegExp, string][] = [
  [/(^|\.)goodnotes\.com$/, "GoodNotes"],
  [/(^|\.)geogebra\.org$/, "GeoGebra"],
  [/(^|\.)(docs|drive)\.google\.com$/, "Google Drive"],
  [/(^|\.)(onedrive\.live\.com|1drv\.ms|sharepoint\.com)$/, "OneDrive"],
  [/(^|\.)icloud\.com$/, "iCloud"],
  [/(^|\.)dropbox\.com$/, "Dropbox"],
  [/(^|\.)wikipedia\.org$/, "Wikipedia"],
  [/(^|\.)learningapps\.org$/, "LearningApps"],
  [/(^|\.)padlet\.com$/, "Padlet"],
  [/(^|\.)canva\.com$/, "Canva"],
];

export type WebLink = { url: string; host: string; dienst: string | null };

/** Prüft einen beliebigen Link: nur http(s), keine Zugangsdaten in der Adresse. */
export function webLinkLesen(url: string): WebLink | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || !u.hostname.includes(".")) return null;
  const host = u.hostname.replace(/^www\./, "");
  const dienst = BEKANNT.find(([r]) => r.test(host))?.[1] ?? null;
  return { url: u.toString(), host, dienst };
}

/* ------------------------------------------------------------------ */
/* Was die KI zurückgeben darf (Structured Outputs)                    */
/* ------------------------------------------------------------------ */

const kiKarte = z.object({ vorne: z.string(), hinten: z.string() });
const kiFrage = z.object({ frage: z.string(), antworten: z.array(z.string()), richtig: z.number().int(), erklaerung: z.string() });
const kiAufgabe = z.object({ frage: z.string(), loesung: z.string() });

export const kiBlockSchema = z.discriminatedUnion("typ", [
  z.object({ typ: z.literal("ueberschrift"), text: z.string() }),
  z.object({ typ: z.literal("text"), md: z.string() }),
  z.object({ typ: z.literal("kasten"), art: z.enum(KASTEN_ARTEN), titel: z.string(), md: z.string() }),
  z.object({ typ: z.literal("lernkarten"), titel: z.string(), karten: z.array(kiKarte) }),
  z.object({ typ: z.literal("quiz"), titel: z.string(), fragen: z.array(kiFrage) }),
  z.object({ typ: z.literal("aufgaben"), titel: z.string(), aufgaben: z.array(kiAufgabe) }),
  // einen vorhandenen Block unverändert lassen (Bilder, Videos, Dateien, Links, oder Text, der passt)
  z.object({ typ: z.literal("behalten"), id: z.string() }),
]);

export const kiSeiteSchema = z.object({
  titel: z.string(),
  beschreibung: z.string(),
  bloecke: z.array(kiBlockSchema),
  /** kurze Notiz an die Lehrkraft: was gemacht wurde, was unsicher ist */
  hinweis: z.string(),
});
export type KiSeite = z.infer<typeof kiSeiteSchema>;

/** Macht aus der KI-Antwort echte Blöcke: neue ids, „behalten“ holt den alten Block, ungültige fallen weg. */
export function kiBloeckeUebernehmen(ki: KiSeite["bloecke"], alt: Block[]): Block[] {
  const altNachId = new Map(alt.map((b) => [b.id, b]));
  const aus: Block[] = [];
  const schonDa = new Set<string>();
  for (const k of ki) {
    if (k.typ === "behalten") {
      const b = altNachId.get(k.id);
      if (b && !schonDa.has(b.id)) {
        aus.push(b);
        schonDa.add(b.id);
      }
      continue;
    }
    const kandidat = { ...k, id: neueId() } as Block;
    if (kandidat.typ === "quiz") {
      kandidat.fragen = kandidat.fragen
        .filter((f) => f.antworten.length >= 2)
        .map((f) => ({ ...f, richtig: Math.min(Math.max(0, f.richtig), f.antworten.length - 1) }));
    }
    const g = blockSchema.safeParse(kandidat);
    if (g.success) aus.push(g.data);
  }
  return aus;
}
