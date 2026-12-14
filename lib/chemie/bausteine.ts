/**
 * Lernseiten-Bausteine „molekuel“ (Schalter molekuel) und „reaktionsgleichung“ (Schalter reaktionsgleichung):
 * Schema (lib/bloecke.ts nimmt es in blockSchema auf), leere Bausteine, Säubern, KI-Schema und KI-Übernahme sowie der
 * Text-Ersatz (für Tutor, Suche, Export und als Anzeige, wenn der Schalter aus ist). Ohne Abhängigkeit von lib/bloecke.ts.
 */
import { z } from "zod";
import { gleichungAusgleichen, gleichungLesen, type AusgleichErgebnis } from "./ausgleichen";
import { formelLesen, formelTextUnicode, formelUnicode, hillFormel } from "./formel";
import { GRUPPEN_ARTEN, MAX_ATOME, molekuelBauen, molVorlage, type GruppenArt, type MolEingabe, type MolErgebnis } from "./molekuel";
import { GRUPPEN_DE } from "./gruppen-texte";

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

export const MOL_ANSICHTEN = ["beide", "struktur", "modell"] as const;
export const MOL_STRICHE = ["valenz", "skelett"] as const;

const molAtom = z.object({
  el: z.string().max(3),
  ladung: z.number().int().min(-4).max(4).optional(),
  x: z.number().finite().min(-100).max(100).optional(),
  y: z.number().finite().min(-100).max(100).optional(),
  z: z.number().finite().min(-100).max(100).optional(),
});
const molBindung = z.object({ a: z.number().int().min(1).max(MAX_ATOME), b: z.number().int().min(1).max(MAX_ATOME), ordnung: z.number().int().min(1).max(3) });

/**
 * Molekül: Vorlage (lib/chemie/molekuel.ts MOL_VORLAGEN) oder eigene Atome/Bindungen (Atome ab 1 gezählt; Wasserstoff
 * ergänzt die App, wenn `wasserstoff`). Sind Atome angegeben, gelten sie (auch mit Vorlage); sonst die Vorlage.
 * `finde` = Art einer funktionellen Gruppe für die Frage „Finde die …-Gruppe“ (leer = keine Frage).
 */
export const molekuelBlockSchema = z.object({
  id,
  typ: z.literal("molekuel"),
  titel: kurz,
  text: md,
  vorlage: z.string().max(40),
  name: kurz,
  formel: z.string().max(80),
  atome: z.array(molAtom).max(MAX_ATOME),
  bindungen: z.array(molBindung).max(MAX_ATOME * 2),
  wasserstoff: z.boolean(),
  ansicht: z.enum(MOL_ANSICHTEN),
  strich: z.enum(MOL_STRICHE),
  gruppen: z.boolean(),
  finde: z.string().max(20),
});

/** Reaktionsgleichung: Formeln links und rechts (Zustand darf dranstehen: „H2O(l)“), `zustaende` = Zustände zeigen */
export const reaktionBlockSchema = z.object({
  id,
  typ: z.literal("reaktionsgleichung"),
  titel: kurz,
  text: md,
  links: z.array(z.string().max(80)).max(6),
  rechts: z.array(z.string().max(80)).max(6),
  zustaende: z.boolean(),
});

export type MolekuelBlock = z.infer<typeof molekuelBlockSchema>;
export type ReaktionBlock = z.infer<typeof reaktionBlockSchema>;

/** Schalter molekuel bzw. reaktionsgleichung: nur dann stehen die Bausteine in der Palette */
export const CHEMIE_TYPEN = ["molekuel", "reaktionsgleichung"] as const;

export function leererMolekuel(blockId: string): MolekuelBlock {
  const v = molVorlage("ethanol")!;
  return {
    id: blockId,
    typ: "molekuel",
    titel: "",
    text: "Dreh das Modell und tippe auf die markierte Gruppe.",
    vorlage: v.id,
    name: v.name,
    formel: v.formel,
    atome: v.atome,
    bindungen: v.bindungen,
    wasserstoff: true,
    ansicht: "beide",
    strich: v.strich,
    gruppen: true,
    finde: "",
  };
}

export function leereReaktion(blockId: string): ReaktionBlock {
  return { id: blockId, typ: "reaktionsgleichung", titel: "", text: "Gleiche die Gleichung aus: Ändere die Zahlen vor den Stoffen, bis links und rechts gleich viele Atome stehen.", links: ["Fe2O3", "C"], rechts: ["Fe", "CO2"], zustaende: false };
}

/* ------------------------------ Molekül ------------------------------ */

/** Beschreibung zum Bauen: eigene Atome, sonst die der Vorlage */
export function molekuelEingabe(b: Pick<MolekuelBlock, "vorlage" | "atome" | "bindungen" | "wasserstoff" | "formel">): MolEingabe | null {
  if (b.atome?.length) return { atome: b.atome, bindungen: b.bindungen ?? [], wasserstoff: b.wasserstoff !== false, formel: b.formel ?? "" };
  const v = molVorlage(b.vorlage ?? "");
  return v ? { atome: v.atome, bindungen: v.bindungen, wasserstoff: v.wasserstoff, formel: b.formel?.trim() ? b.formel : v.formel } : null;
}

export function molekuelAusBlock(b: MolekuelBlock, ohneLayout = false): MolErgebnis {
  const e = molekuelEingabe(b);
  return e ? molekuelBauen(e, { ohneLayout }) : { ok: false, fehler: "Keine Atome und keine Vorlage." };
}

/** Name zum Anzeigen: Titel, sonst Name, sonst Name der Vorlage */
export function molekuelName(b: Pick<MolekuelBlock, "titel" | "name" | "vorlage">): string {
  return b.titel?.trim() || b.name?.trim() || molVorlage(b.vorlage ?? "")?.name || "";
}

/** Summenformel zum Anzeigen: die angegebene, wenn sie zu den Atomen passt – sonst die aus den Atomen (Unicode) */
export function molekuelFormelText(b: MolekuelBlock, e: MolErgebnis): string {
  if (e.ok && e.molekuel.formelPasst !== true) return formelTextUnicode(hillFormel(e.molekuel.formel) + (e.molekuel.ladung ? `^${Math.abs(e.molekuel.ladung)}${e.molekuel.ladung > 0 ? "+" : "-"}` : ""));
  const f = b.formel?.trim() || molVorlage(b.vorlage)?.formel || "";
  return f ? formelTextUnicode(f) : "";
}

export function istGruppenArt(s: string): s is GruppenArt {
  return (GRUPPEN_ARTEN as readonly string[]).includes(s);
}

/** Frage „Finde die …-Gruppe“, wenn es die Gruppe im Molekül gibt */
export function molekuelFinde(b: MolekuelBlock, e: MolErgebnis): GruppenArt | null {
  const f = b.finde?.trim() ?? "";
  return istGruppenArt(f) && e.ok && e.molekuel.gruppen.some((g) => g.art === f) ? f : null;
}

/** Säubern (KI, Baukasten): Vorlage bekannt oder Atome baubar; Frage nur mit vorhandener Gruppe */
export function molekuelSaeubern(b: MolekuelBlock): MolekuelBlock | null {
  const vorlage = molVorlage(b.vorlage?.trim() ?? "") ? b.vorlage.trim() : "";
  const sauber: MolekuelBlock = {
    ...b,
    vorlage,
    titel: (b.titel ?? "").trim().slice(0, 300),
    name: (b.name ?? "").trim().slice(0, 300),
    formel: (b.formel ?? "").trim().slice(0, 80),
    ansicht: (MOL_ANSICHTEN as readonly string[]).includes(b.ansicht) ? b.ansicht : "beide",
    strich: (MOL_STRICHE as readonly string[]).includes(b.strich) ? b.strich : "valenz",
  };
  const e = molekuelAusBlock(sauber, true);
  if (!e.ok) return null;
  return { ...sauber, finde: molekuelFinde(sauber, e) ?? "" };
}

export function molekuelText(b: MolekuelBlock): string {
  const e = molekuelAusBlock(b, true);
  const name = molekuelName(b) || "Molekül";
  const formel = molekuelFormelText(b, e);
  const zeilen = [`**Molekül: ${name}**${formel ? ` – Summenformel ${formel}` : ""}`];
  if (b.text?.trim()) zeilen.push("", b.text.trim());
  if (e.ok && e.molekuel.gruppen.length) {
    const arten = [...new Set(e.molekuel.gruppen.map((g) => g.art))];
    zeilen.push("", `Funktionelle Gruppen: ${arten.map((a) => `${GRUPPEN_DE[a].name} (${GRUPPEN_DE[a].formel})`).join(", ")}`);
  }
  const finde = molekuelFinde(b, e);
  if (finde) zeilen.push("", `Frage: Wo ist die ${GRUPPEN_DE[finde].name}?`, `Lösung: ${GRUPPEN_DE[finde].name} (${GRUPPEN_DE[finde].formel}) – ${GRUPPEN_DE[finde].erklaerung}`);
  return zeilen.join("\n").trim();
}

/* ------------------------------ Reaktionsgleichung ------------------------------ */

export function reaktionErgebnis(b: Pick<ReaktionBlock, "links" | "rechts">): AusgleichErgebnis {
  return gleichungAusgleichen((b.links ?? []).map((s) => s.trim()).filter(Boolean), (b.rechts ?? []).map((s) => s.trim()).filter(Boolean));
}

/** Gleichung als Text (Unicode); mit Koeffizienten (1 wird weggelassen) */
export function gleichungText(links: string[], rechts: string[], k?: number[], mitZustand = false, pfeil = "→"): string {
  const g = gleichungLesen(links, rechts);
  const teil = (liste: string[], start: number) =>
    liste
      .map((s, i) => {
        const f = g.ok ? (start === 0 ? g.gleichung.links[i] : g.gleichung.rechts[i]) : null;
        const t = f ? formelUnicode(f, mitZustand) : s;
        const z = k?.[start + i];
        return z && z !== 1 ? `${z} ${t}` : t;
      })
      .join(" + ");
  return `${teil(links, 0)} ${pfeil} ${teil(rechts, links.length)}`;
}

export function reaktionSaeubern(b: ReaktionBlock): ReaktionBlock | null {
  const links = (b.links ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const rechts = (b.rechts ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const sauber = { ...b, titel: (b.titel ?? "").trim().slice(0, 300), links, rechts, zustaende: !!b.zustaende };
  return reaktionErgebnis(sauber).status === "ok" ? sauber : null;
}

export function reaktionText(b: ReaktionBlock): string {
  const links = (b.links ?? []).map((s) => s.trim()).filter(Boolean);
  const rechts = (b.rechts ?? []).map((s) => s.trim()).filter(Boolean);
  const e = reaktionErgebnis(b);
  const zeilen = [`**Reaktionsgleichung${b.titel?.trim() ? `: ${b.titel.trim()}` : ""}**`];
  if (b.text?.trim()) zeilen.push("", b.text.trim());
  zeilen.push("", `Gleichung: ${gleichungText(links, rechts, undefined, b.zustaende)}`);
  if (e.status === "ok") zeilen.push(`Ausgeglichen: ${gleichungText(links, rechts, e.koeffizienten, b.zustaende)}`);
  return zeilen.join("\n").trim();
}

/** Liest die Formel einer Zeile für die Vorschau im Baukasten (Unicode oder Fehlertext) */
export function formelVorschau(s: string): { ok: boolean; text: string } {
  const g = formelLesen(s);
  return g.ok ? { ok: true, text: formelUnicode(g.formel, true) } : { ok: false, text: g.fehler };
}

/* ------------------------------ KI ------------------------------ */

/** KI-Schema (lib/ki-bau.ts CHEMIE_TEXT): Atome mit Element und Ladung, Bindungen mit Atom-Nummern ab 1 */
export const molekuelKiSchema = z.object({
  typ: z.literal("molekuel"),
  titel: z.string(),
  text: z.string(),
  vorlage: z.string(),
  name: z.string(),
  formel: z.string(),
  atome: z.array(z.object({ el: z.string(), ladung: z.number().int() })),
  bindungen: z.array(z.object({ a: z.number().int(), b: z.number().int(), ordnung: z.number().int() })),
  ansicht: z.enum(MOL_ANSICHTEN),
  strich: z.enum(MOL_STRICHE),
  gruppen: z.boolean(),
  finde: z.string(),
});
export const reaktionKiSchema = z.object({ typ: z.literal("reaktionsgleichung"), titel: z.string(), text: z.string(), links: z.array(z.string()), rechts: z.array(z.string()), zustaende: z.boolean() });

/**
 * KI-Molekül übernehmen: die Atome müssen zur angegebenen Summenformel passen (sonst ist das Molekül falsch beschrieben
 * – mit bekannter Vorlage nimmt Prepped die Vorlage, sonst fällt der Baustein weg).
 */
export function molekuelAusKi(k: z.infer<typeof molekuelKiSchema>, blockId: string): MolekuelBlock | null {
  const atome = (k.atome ?? []).slice(0, MAX_ATOME).map((a) => (a.ladung ? { el: String(a.el), ladung: Math.max(-4, Math.min(4, Math.round(a.ladung))) } : { el: String(a.el) }));
  const bindungen = (k.bindungen ?? []).slice(0, MAX_ATOME * 2).map((x) => ({ a: Math.round(x.a), b: Math.round(x.b), ordnung: Math.max(1, Math.min(3, Math.round(x.ordnung))) }));
  const roh: MolekuelBlock = { id: blockId, typ: "molekuel", titel: k.titel, text: k.text, vorlage: k.vorlage, name: k.name, formel: k.formel, atome, bindungen, wasserstoff: true, ansicht: k.ansicht, strich: k.strich, gruppen: k.gruppen, finde: k.finde };
  let b = molekuelSaeubern(roh);
  const v = molVorlage(k.vorlage?.trim() ?? "");
  if (b && atome.length) {
    const e = molekuelAusBlock(b, true);
    if (!e.ok || e.molekuel.formelPasst === false || (!k.formel.trim() && !v)) b = null;
  }
  if (!b && v) b = molekuelSaeubern({ ...roh, atome: [], bindungen: [], formel: "" });
  if (!b) return null;
  const g = molekuelBlockSchema.safeParse(JSON.parse(JSON.stringify(b)));
  return g.success ? g.data : null;
}

export function reaktionAusKi(k: z.infer<typeof reaktionKiSchema>, blockId: string): ReaktionBlock | null {
  const b = reaktionSaeubern({ id: blockId, typ: "reaktionsgleichung", titel: k.titel, text: k.text, links: k.links ?? [], rechts: k.rechts ?? [], zustaende: !!k.zustaende });
  if (!b) return null;
  const g = reaktionBlockSchema.safeParse(b);
  return g.success ? g.data : null;
}
