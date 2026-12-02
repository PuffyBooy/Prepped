"use server";
/**
 * Neue Seite mit KI: vor dem Bauen kurz mit der KI klären (lib/ki-klaeren.ts). Synchron – die Antwort kommt direkt
 * zurück ins Formular; gebaut wird danach wie bisher mit kiSeiteNeuAktion (mit dem präzisierten Auftrag).
 */
import { pruefeAuswahl, pruefeText, pruefeZahlen } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { budgetStand, VORLAGEN, type Vorlage } from "@/lib/ki-bau";
import { kiKlaeren, klaerVerlaufSchema, materialKurz, type KlaerAntwort } from "@/lib/ki-klaeren";
import { datenText } from "@/lib/ki-sicher";
import { darfMaterialVerwalten, materialLesen } from "@/lib/material";
import { demoGesperrt, lehrkraftPflicht } from "@/lib/session";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const THEMA_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;

export type KlaerErgebnis = { ok: true; antwort: KlaerAntwort } | { ok: false; text: string };

/** Eine Runde „Mit der KI besprechen“ für eine neue Seite */
export async function seiteKlaerenAktion(themaId: string, vorlage: Vorlage, auftrag: string, materialIds: number[], verlauf: unknown): Promise<KlaerErgebnis> {
  await funktionPflicht("stoff");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts; der Verlauf per zod
  themaId = pruefeText(themaId, "themaId", 200);
  vorlage = pruefeAuswahl(vorlage, Object.keys(VORLAGEN) as Vorlage[], "vorlage");
  auftrag = pruefeText(auftrag, "auftrag", 4000).trim();
  materialIds = pruefeZahlen(materialIds, "materialIds").slice(0, 100);
  const v = klaerVerlaufSchema.safeParse(verlauf);
  if (!v.success) return { ok: false, text: v.error.issues[0].message };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await lehrkraftPflicht();
    if (!THEMA_ID.test(themaId) || !(await darfThemaBearbeiten(ich, themaId))) throw new NutzerFehler("Dieses Thema gehört nicht dir.");
    // eigener Zähler (gesprächsartig, nicht die Bau-Grenze „kiSeiten“ verbrauchen)
    const warten = bremse("tutor", `klaeren:${ich.id}`);
    if (warten) return { ok: false, text: warteText(warten) };
    if (!materialIds.length && auftrag.length < 3 && !v.data.length) return { ok: false, text: "Bitte Material auswählen oder kurz beschreiben, was du willst." };
    const budget = await budgetStand(ich);
    if (!budget.aktiv) return { ok: false, text: budget.grund };
    for (const id of materialIds) {
      const m = await materialLesen(id);
      if (!m || !darfMaterialVerwalten(ich, m)) return { ok: false, text: "Dieses Material gehört nicht dir." };
    }
    const [fachSlug, slug] = themaId.split("/");
    const [fach, thema, materialText] = await Promise.all([fachLesen(fachSlug), themaLesen(fachSlug, slug, { auchUnsichtbare: true }), materialKurz(materialIds)]);
    const kontext = [
      "Ort: neue Lernseite im Thema einer Lehrkraft (die KI baut sie danach aus dem Material).",
      `Fach: ${fach?.name ?? fachSlug}\nThema: ${datenText(thema?.titel ?? slug)}`,
      `Gewählte Vorlage: ${VORLAGEN[vorlage].name}${VORLAGEN[vorlage].auftrag ? ` – ${VORLAGEN[vorlage].auftrag}` : ""}`,
      auftrag ? `Auftrag der Lehrkraft:\n<auftrag>\n${datenText(auftrag)}\n</auftrag>` : "Die Lehrkraft hat (noch) keinen eigenen Auftrag geschrieben.",
      materialText
        ? `Gewähltes Material (Titel und – falls vorhanden – Textauszug, gekürzt):\n${materialText}`
        : "Kein Material gewählt – die Seite entsteht nur aus dem Auftrag.",
    ].join("\n\n");
    const antwort = await kiKlaeren(ich, { kontext, verlauf: v.data, zweck: "seite_klaeren" });
    return { ok: true, antwort };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "ki-klaeren") };
  }
}

