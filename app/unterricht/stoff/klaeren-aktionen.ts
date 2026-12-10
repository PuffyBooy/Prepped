"use server";
/**
 * Neue Seite mit KI – „KI schlägt vor“ (seiteVorschlagAktion): Die KI schlägt aus Material und eingefügtem Text eine Liste von Seiten vor;
 * gebaut wird danach mit kiSeitenBauenAktion (app/unterricht/stoff/aktionen.ts).
 */
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { kiVorschlagen, klaerVerlaufSchema, materialKurz, vorschlagArten, type VorschlagAntwort } from "@/lib/ki-klaeren";
import { datenText } from "@/lib/ki-sicher";
import { darfMaterialVerwalten, MATERIAL_TEXT_MAX, materialLesen } from "@/lib/material";
import { demoGesperrt, lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten, seitenDesThemas } from "@/lib/stoff";
import { podcastsBereit } from "@/lib/stimme";
import { z } from "zod";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const THEMA_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;

export type VorschlagErgebnis = { ok: true; antwort: VorschlagAntwort } | { ok: false; text: string };

/** So viel vom eingefügten Text bekommt die KI für den Vorschlag (gebaut wird später mit dem ganzen Text) */
const TEXT_ZEICHEN = 6000;

const vorschlagSchema = z.object({
  themaId: z.string().regex(THEMA_ID, "Dieses Thema gibt es nicht."),
  materialIds: z.array(z.number().int().positive()).max(100, "Höchstens 100 Materialien auf einmal."),
  text: z.string().max(MATERIAL_TEXT_MAX, `Der Text ist zu lang (höchstens ${MATERIAL_TEXT_MAX.toLocaleString("de-AT")} Zeichen).`).default(""),
  wunsch: z.string().max(4000, "Wunsch: höchstens 4000 Zeichen.").default(""),
  verlauf: klaerVerlaufSchema,
});

/** Eine Runde „KI schlägt vor“: welche Seiten soll die KI in diesem Thema bauen? */
export async function seiteVorschlagAktion(daten: unknown): Promise<VorschlagErgebnis> {
  await funktionPflicht("stoff");
  const g = vorschlagSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const { themaId, materialIds, verlauf } = g.data;
  const text = g.data.text.trim();
  const wunsch = g.data.wunsch.trim();
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await lehrkraftPflicht();
    if (!(await darfThemaBearbeiten(ich, themaId))) throw new NutzerFehler("Dieses Thema gehört nicht dir.");
    const warten = bremse("tutor", `klaeren:${ich.id}`);
    if (warten) return { ok: false, text: warteText(warten) };
    if (!materialIds.length && text.length < 20 && wunsch.length < 3 && !verlauf.length)
      return { ok: false, text: "Bitte Material auswählen, Stoff als Text einfügen oder kurz beschreiben, was du willst." };
    const budget = await budgetStand(ich);
    if (!budget.aktiv) return { ok: false, text: budget.grund };
    for (const id of materialIds) {
      const m = await materialLesen(id);
      if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
    }
    const [fachSlug, slug] = themaId.split("/");
    const [fach, thema, seiten, materialText, stimme] = await Promise.all([
      fachLesen(fachSlug),
      themaLesen(fachSlug, slug, { auchUnsichtbare: true }),
      seitenDesThemas(themaId),
      materialKurz(materialIds),
      podcastsBereit(),
    ]);
    const kontext = [
      "Ort: neue Lernseiten im Thema einer Lehrkraft (die KI baut sie danach aus dem Material).",
      `Fach: ${fach?.name ?? fachSlug}\nThema: ${datenText(thema?.titel ?? slug)}`,
      seiten.length
        ? `Seiten, die es im Thema schon gibt:\n${seiten.map((s) => `- ${datenText(s.titel)}${s.ordner ? ` (${datenText(s.ordner)})` : ""}`).join("\n")}`
        : "Im Thema gibt es noch keine Seiten.",
      wunsch ? `Wunsch der Lehrkraft:\n<auftrag>\n${datenText(wunsch)}\n</auftrag>` : "Die Lehrkraft hat keinen eigenen Wunsch geschrieben – schlag vor, was zum Material passt.",
      materialText ? `Gewähltes Material (Titel und – falls vorhanden – Textauszug, gekürzt):\n${materialText}` : "",
      text
        ? `Von der Lehrkraft eingefügter Stoff${text.length > TEXT_ZEICHEN ? " (Anfang, gekürzt)" : ""}:\n<material titel="eingefügter Text">\n${datenText(text.slice(0, TEXT_ZEICHEN))}${text.length > TEXT_ZEICHEN ? " …" : ""}\n</material>`
        : "",
      !materialText && !text ? "Kein Material gewählt – die Seiten entstehen nur aus dem Wunsch." : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const antwort = await kiVorschlagen(ich, { kontext, verlauf, arten: vorschlagArten(stimme), zweck: "seite_vorschlag" });
    return { ok: true, antwort };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "ki-klaeren") };
  }
}
