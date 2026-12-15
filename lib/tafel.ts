import { istLayout, type Block, type BlockTyp, type SeitenBlock } from "@/lib/bloecke";

/**
 * Tafel-Modus (Schalter tafel_modus, components/seite/Tafel.tsx): die Bausteine einer Lernseite als Folge von Schritten,
 * die nacheinander an der Tafel erscheinen.
 *
 * - Überschriften (Baustein „Überschrift“, Titel eines Abschnitts) wischen die Tafel: dort beginnt eine neue Tafel.
 * - Titel von Tabs, Karten-Raster und „Aufklappen“ sind kleine Zwischentitel (die Tafel bleibt).
 * - Text-Bausteine erscheinen absatzweise (Formeln $$…$$ und Code ``` bleiben zusammen, „…:“ zieht den nächsten Absatz mit,
 *   sehr kurze Absätze hängen am nächsten).
 * - „Erst raten“: die Frage als Denkanstoß, dann der Inhalt, dann „Warum?“.
 * - Übungen (Quiz, Lückentext, Aufgaben …), Dateien und Links kommen nicht an die Tafel: sie bleiben auf der Seite
 *   (ruhiger, und Ergebnisse landen nicht doppelt im Fehlerheft). Wie viele es sind, zeigt der Schluss der Tafel.
 */
export type TafelSchritt =
  | { id: string; art: "titel"; text: string; neueTafel: boolean }
  | { id: string; art: "text"; md: string }
  | { id: string; art: "frage"; text: string }
  | { id: string; art: "warum"; md: string }
  | { id: string; art: "block"; block: Block };

/** Übungen: bleiben auf der Seite */
const UEBUNGEN = new Set<BlockTyp>([
  "lernkarten",
  "quiz",
  "aufgaben",
  "lueckentext",
  "zuordnen",
  "reihenfolge",
  "richtigfalsch",
  "rechnen",
  "fehlersuche",
  "erklaeren",
  "vokabeln",
  "schreiben",
  "variante",
  "waage",
  "zeitquiz",
  "memo",
  "quelle",
  "beschriftung",
  "bilder_quiz",
  "code",
]);
/** Gehören nicht an die Tafel (keine Erklärung) */
const NICHT = new Set<BlockTyp>(["datei", "link"]);

export function tafelSchritte(bloecke: SeitenBlock[]): { schritte: TafelSchritt[]; uebungen: number } {
  const schritte: TafelSchritt[] = [];
  let uebungen = 0;
  const titel = (id: string, text: string, neueTafel: boolean) => {
    if (text.trim()) schritte.push({ id, art: "titel", text: text.trim(), neueTafel });
  };
  const gehe = (liste: SeitenBlock[]) => {
    for (const b of liste) {
      if (istLayout(b)) {
        switch (b.typ) {
          case "abschnitt":
            titel(`${b.id}~titel`, b.titel, true);
            gehe(b.bloecke);
            break;
          case "spalten":
            b.spalten.forEach((s) => gehe(s.bloecke));
            break;
          case "raster":
            b.karten.forEach((k, i) => {
              titel(`${b.id}~${i}`, k.titel, false);
              gehe(k.bloecke);
            });
            break;
          case "tabs":
            b.tabs.forEach((t, i) => {
              titel(`${b.id}~${i}`, t.titel, false);
              gehe(t.bloecke);
            });
            break;
          case "aufklappen":
            titel(`${b.id}~titel`, b.titel, false);
            gehe(b.bloecke);
            break;
          case "vorhersage":
            if (b.frage.trim()) schritte.push({ id: `${b.id}~frage`, art: "frage", text: b.frage.trim() });
            gehe(b.bloecke);
            if (b.erklaerung.trim()) schritte.push({ id: `${b.id}~warum`, art: "warum", md: b.erklaerung });
            break;
        }
        continue;
      }
      if (UEBUNGEN.has(b.typ)) {
        uebungen++;
        continue;
      }
      if (NICHT.has(b.typ)) continue;
      if (b.typ === "ueberschrift") titel(b.id, b.text, true);
      else if (b.typ === "text") absaetze(b.md).forEach((md, i) => schritte.push({ id: `${b.id}~${i}`, art: "text", md }));
      else schritte.push({ id: b.id, art: "block", block: b });
    }
  };
  gehe(bloecke);
  return { schritte, uebungen };
}

/** Index des Schritts, mit dem die Tafel von Schritt i beginnt (die letzte Überschrift davor) */
export function tafelAnfang(schritte: TafelSchritt[], i: number): number {
  for (let j = Math.min(i, schritte.length - 1); j > 0; j--) {
    const s = schritte[j];
    if (s.art === "titel" && s.neueTafel) return j;
  }
  return 0;
}

/** Wie lange ein Schritt beim automatischen Weiterschalten stehen bleibt (ms): kurz bei Titeln, länger bei viel Text */
export function tafelDauer(s: TafelSchritt): number {
  const zeichen = s.art === "titel" || s.art === "frage" ? s.text.length : s.art === "block" ? 300 : s.md.length;
  return Math.round(Math.min(14_000, Math.max(3_500, 2_500 + zeichen * 45)));
}

/** Teilt Markdown in Absätze – Formel- und Code-Blöcke bleiben ganz, Einleitungen mit „:“ und Kurzes hängen am Nächsten */
export function absaetze(md: string): string[] {
  const roh: string[] = [];
  let teil: string[] = [];
  let code = false;
  let formel = false;
  for (const zeile of md.replace(/\r\n?/g, "\n").split("\n")) {
    const z = zeile.trim();
    if (z.startsWith("```") || z.startsWith("~~~")) code = !code;
    else if (!code && (z.match(/\$\$/g)?.length ?? 0) % 2 === 1) formel = !formel;
    if (!z && !code && !formel) {
      if (teil.length) roh.push(teil.join("\n"));
      teil = [];
    } else teil.push(zeile);
  }
  if (teil.length) roh.push(teil.join("\n"));
  const aus: string[] = [];
  let offen = "";
  for (const r of roh) {
    const ganz = offen ? `${offen}\n\n${r}` : r;
    const t = r.trim();
    // Einleitung („So geht's:“), Zwischentitel (# …) oder sehr kurz: mit dem nächsten Absatz zusammen
    if (t.endsWith(":") || /^#{1,6}\s/.test(t) || t.length < 40) offen = ganz;
    else {
      aus.push(ganz);
      offen = "";
    }
  }
  if (offen) {
    if (aus.length && offen.trim().length < 40 && !/^#{1,6}\s/.test(offen.trim())) aus[aus.length - 1] += `\n\n${offen}`;
    else aus.push(offen);
  }
  return aus.filter((a) => a.trim());
}
