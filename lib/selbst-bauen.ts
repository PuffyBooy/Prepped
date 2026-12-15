import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { fachInfo, klasse, klassenMitglied, pruefung, stoffSeite, stoffThema, themaInfo } from "@/lib/db/schema";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { gruppeMitRechten } from "@/lib/gruppen";
import { faecherLesen } from "@/lib/inhalte";
import { uploadSperre } from "@/lib/kostenbremse";
import { gruppenPfad } from "@/lib/kurz-id";
import { MATERIAL_TYPEN } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { ARTEN, type Art } from "@/lib/pruefungen";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

/**
 * Selbst bauen (Schalter „selbst_bauen“): Der Knopf „+ Hochladen“ führt Schüler:innen zu /hochladen. Dort laden sie
 * eigene Unterlagen hoch, wählen nur ein Fach ODER eine eigene Lerngruppe, und die KI baut gleich Lernseiten – ohne dass
 * Admin oder Lehrkraft etwas freigeben müssen (lib/stoff-bau.ts autoFreigabe):
 *   - Fach: Stapel mit stoff_bau.privat; die Themen sind thema_info.privat und gehören der Person – sehen dürfen sie nur
 *     sie selbst, der Admin und ihre Lehrkräfte im Fach (lib/zugang.ts), bis der Admin sie für alle oder eine Klasse freigibt.
 *   - Lerngruppe (klasse.art „gruppe“, Recht „beitragen“): wie der Gruppen-Upload, nur gleich für die Gruppe freigegeben.
 * Freiwillig: „Wofür?“ als Text und eine eigene Prüfung (pruefung.nur_fuer = die Person), die gleich mit angelegt und mit
 * den gebauten Themen verknüpft wird. Dieselben Sperren wie beim Gruppen-Upload: Eltern-OK unter 14, KI-Einwilligung,
 * Kostenbremse, Stapel pro Monat laut Plan. Eltern-OK streng (kiSperreStreng): ohne ausdrückliches „mindestens 14“
 * zählt die Person wie unter 14.
 */

/** Darf die Person „Selbst bauen“ sehen? Nur Schüler:innen, Schalter an, nicht in der Demo */
export async function selbstBauenAn(ich: AktuellerNutzer | null): Promise<boolean> {
  if (!ich || ich.demo || ich.rolle !== "mitglied") return false;
  return schalterAn("selbst_bauen", ich);
}

/**
 * Darf die Person jetzt hochladen bzw. einen Stapel starten oder bearbeiten? null = ja, sonst ein freundlicher Text.
 * klasseId = Ziel Lerngruppe (dann nur art „gruppe“ mit Recht „beitragen“). Mit ki = true auch Eltern-OK und
 * KI-Einwilligung (die Dateien gehen an die KI: Vorprüfung, Seitenbau, große PDFs gleich nach dem Upload).
 */
export async function selbstUploadGrund(ich: AktuellerNutzer, opt: { klasseId?: number | null; ki?: boolean } = {}): Promise<string | null> {
  if (!(await selbstBauenAn(ich))) return "Lernseiten bauen ist noch nicht freigeschaltet.";
  if (ich.ansichtVon) return "Nur ansehen: Ändern geht hier nicht.";
  if (opt.klasseId) {
    const z = await gruppeMitRechten(ich, opt.klasseId);
    if (!z) return "Diese Gruppe gibt es nicht (mehr).";
    if (z.g.art !== "gruppe") return "Das geht nur in Lerngruppen.";
    if (!z.rechte.beitragen) return "In dieser Gruppe kannst du nichts hochladen.";
  }
  const sperre = await uploadSperre(ich);
  if (sperre) return sperre;
  if (opt.ki) {
    // Kinderschutz streng: ohne ausdrückliches „mindestens 14“ (mind14 null oder false) zählt die Person wie unter 14 –
    // die KI baut erst mit Zustimmung der Eltern (lib/eltern.ts kiSperreStreng, unabhängig vom Schalter eltern_zustimmung)
    const eltern = (await kiSperreStreng(ich))?.text ?? null;
    if (eltern) return eltern;
    const einwilligung = await schuelerKiEinwilligungGrund(ich);
    if (einwilligung) return einwilligung;
  }
  return null;
}

/** Was hochgeladen werden darf: alles wie beim Material, aber keine Videos (wie in Gruppen) */
export function selbstDateiErlaubt(name: string) {
  const info = MATERIAL_TYPEN[endung(name)];
  return Boolean(info) && info.art !== "video";
}

export type HochladenZiele = {
  faecher: { slug: string; name: string }[];
  gruppen: { id: number; name: string }[];
};

/** Wohin kann die Person bauen? Fächer, die sie sieht (auch ohne Themen), und eigene Lerngruppen mit Recht „beitragen“ */
export async function hochladenZiele(ich: AktuellerNutzer): Promise<HochladenZiele> {
  const [faecher, zeilen] = await Promise.all([
    faecherLesen({ ...(await inhaltOptionen(ich)), auchLeere: true }),
    db
      .select({ id: klasse.id })
      .from(klasse)
      .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
      .where(and(eq(klassenMitglied.userId, ich.id), eq(klasse.art, "gruppe"))),
  ]);
  const gruppen = (await Promise.all(zeilen.map((z) => gruppeMitRechten(ich, z.id))))
    .filter((z): z is NonNullable<typeof z> => Boolean(z && z.g.art === "gruppe" && z.rechte.beitragen))
    .map((z) => ({ id: z.g.id, name: z.g.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
  return { faecher: faecher.map((f) => ({ slug: f.slug, name: f.name })), gruppen };
}

/** Prüfungs-Arten wie bei „Prüfung eintragen“ (/pruefungen) */
export const PRUEFUNG_ARTEN = ARTEN;

/** Datum JJJJ-MM-TT gültig, ab heute und höchstens gut zwei Jahre voraus */
export function pruefungDatumOk(datum: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) return false;
  const t = Date.parse(`${datum}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== datum) return false;
  return datum >= heuteInWien() && (t - Date.now()) / 86_400_000 < 800;
}

/**
 * Eigene Prüfung zum Stapel anlegen (pruefung.nur_fuer = die Person – sieht nur sie, bis der Admin sie für die Klasse
 * freigibt). Titel: „Wofür“ oder die Art, die Uhrzeit (keine eigene Spalte) steht in Titel und Notiz.
 */
export async function selbstPruefungAnlegen(ich: AktuellerNutzer, d: { fach: string; art: Art; datum: string; zeit: string; wofuer: string }): Promise<number> {
  const zeit = /^\d{2}:\d{2}$/.test(d.zeit) ? d.zeit : "";
  const grund = (d.wofuer.trim() || d.art).slice(0, zeit ? 68 : 80);
  const [neu] = await db
    .insert(pruefung)
    .values({
      fach: d.fach,
      art: d.art,
      titel: zeit ? `${grund} (${zeit} Uhr)` : grund,
      datum: d.datum,
      notiz: [zeit ? `Beginn: ${zeit} Uhr.` : "", "Lernseiten dazu mit „+ Hochladen“ selbst gebaut."].filter(Boolean).join(" "),
      themen: [],
      kursId: null,
      nurFuer: ich.id,
      erstelltVon: ich.id,
    })
    .returning({ id: pruefung.id });
  return neu.id;
}

/** Eigene Prüfung wieder löschen (wenn der Stapel gar nicht erst startet) */
export async function selbstPruefungLoeschen(ich: AktuellerNutzer, id: number) {
  await db.delete(pruefung).where(and(eq(pruefung.id, id), eq(pruefung.nurFuer, ich.id)));
}

export type MeinThema = {
  themaId: string;
  titel: string;
  fach: string;
  fachName: string;
  wofuer: string;
  seiten: number;
  sichtbar: boolean;
  /** „Nur für dich“ (privat) oder Stoff einer Lerngruppe (Name, Link) */
  gruppe: { name: string; href: string } | null;
  /** Für eine offizielle Klasse sichtbar (vom Admin freigegeben oder – selbstGeteilt – selbst geteilt, lib/klasse-teilen.ts) */
  klasse: string | null;
  selbstGeteilt: boolean;
  aktualisiertAm: Date;
  pruefung: { id: number; titel: string; datum: string } | null;
};

/**
 * „Mein Stoff“: was die Person selbst gebaut hat – private Themen (nur für sie) und Themen, die sie in Lerngruppen
 * hochgeladen hat. Neueste zuerst. Vom Admin schon für alle freigegebene Themen gehören ihr nicht mehr und fehlen hier.
 */
export async function meinStoff(ich: AktuellerNutzer): Promise<MeinThema[]> {
  const infos = await db
    .select({
      themaId: themaInfo.themaId,
      wofuer: themaInfo.wofuer,
      privat: themaInfo.privat,
      klasseId: themaInfo.klasseId,
      selbstGeteiltAm: themaInfo.selbstGeteiltAm,
      aktualisiertAm: themaInfo.aktualisiertAm,
    })
    .from(themaInfo)
    .where(eq(themaInfo.besitzerId, ich.id))
    .orderBy(desc(themaInfo.aktualisiertAm))
    .limit(200);
  const meine = infos.filter((i) => i.privat || i.klasseId);
  if (!meine.length) return [];
  const ids = meine.map((i) => i.themaId);
  const faecherSlugs = [...new Set(ids.map((id) => id.split("/")[0]))];
  const klassenIds = [...new Set(meine.map((i) => i.klasseId).filter((x): x is number => x !== null))];
  const [themen, seiten, faecher, klassen, pruefungen] = await Promise.all([
    db.select({ fach: stoffThema.fach, slug: stoffThema.slug, titel: stoffThema.titel, sichtbar: stoffThema.sichtbar }).from(stoffThema).where(inArray(stoffThema.fach, faecherSlugs)),
    db.select({ themaId: stoffSeite.themaId, sichtbar: stoffSeite.sichtbar }).from(stoffSeite).where(inArray(stoffSeite.themaId, ids)),
    db.select({ slug: fachInfo.slug, name: fachInfo.name }).from(fachInfo),
    klassenIds.length ? db.select({ id: klasse.id, name: klasse.name, kurzId: klasse.kurzId, art: klasse.art }).from(klasse).where(inArray(klasse.id, klassenIds)) : [],
    db.select({ id: pruefung.id, fach: pruefung.fach, titel: pruefung.titel, datum: pruefung.datum, themen: pruefung.themen }).from(pruefung).where(eq(pruefung.nurFuer, ich.id)),
  ]);
  const thema = new Map(themen.map((t) => [`${t.fach}/${t.slug}`, t]));
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const klasseVon = new Map(klassen.map((k) => [k.id, k]));
  const heute = heuteInWien();
  return meine.flatMap((i): MeinThema[] => {
    const t = thema.get(i.themaId);
    if (!t) return [];
    const [fach, slug] = i.themaId.split("/");
    const k = i.klasseId ? klasseVon.get(i.klasseId) : undefined;
    // Prüfung: die nächste (sonst die letzte) eigene Prüfung, die dieses Thema enthält
    const passende = pruefungen.filter((p) => p.fach === fach && p.themen.includes(slug)).sort((a, b) => a.datum.localeCompare(b.datum));
    const p = passende.find((x) => x.datum >= heute) ?? passende[passende.length - 1];
    return [
      {
        themaId: i.themaId,
        titel: t.titel,
        fach,
        fachName: fachName.get(fach) ?? fach.charAt(0).toUpperCase() + fach.slice(1),
        wofuer: i.wofuer,
        seiten: seiten.filter((s) => s.themaId === i.themaId && s.sichtbar).length,
        sichtbar: t.sichtbar,
        gruppe: !i.privat && k && k.art === "gruppe" ? { name: k.name, href: gruppenPfad(k) } : null,
        klasse: !i.privat && k && k.art !== "gruppe" ? k.name : null,
        selbstGeteilt: Boolean(i.selbstGeteiltAm),
        aktualisiertAm: i.aktualisiertAm,
        pruefung: p ? { id: p.id, titel: p.titel, datum: p.datum } : null,
      },
    ];
  });
}
