import "server-only";
import { and, asc, desc, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einloeseCode, einloesung, klasse, plan, planZuweisung, schule, user, type SchulEinstellungen } from "@/lib/db/schema";
import { anzeigeNameSql } from "@/lib/nutzer-suche";
import { schulenJePerson } from "@/lib/schul-filter";

/**
 * Etappe 3: Abfragen für Admin → Pläne (app/admin/plaene) und das KI-Budget auf der Admin-Seite einer Schule.
 * Die eigentliche Logik (Plan einer Person, Zuweisen, Codes erzeugen und einlösen) steht in lib/plaene.ts.
 */

export type ZielArt = "person" | "klasse" | "schule";
export const ZIEL_ARTEN: ZielArt[] = ["person", "klasse", "schule"];
export const ZIEL_TEXT: Record<ZielArt, string> = { person: "Person", klasse: "Klasse", schule: "Schule" };

export type ZuweisungZeile = {
  id: number;
  planName: string;
  zielArt: ZielArt;
  zielId: string;
  zielName: string;
  von: Date;
  bis: Date | null;
  grund: string;
  notiz: string;
};

/** Namen der Ziele (Person, Klasse, Schule) zu einer Liste von Zuweisungen */
async function zielNamen(ziele: { zielArt: string; zielId: string }[]) {
  const namen = new Map<string, string>();
  const ids = (art: string) => [...new Set(ziele.filter((z) => z.zielArt === art).map((z) => z.zielId))];
  const personen = ids("person");
  const klassen = ids("klasse").map(Number).filter(Number.isSafeInteger);
  const schulen = ids("schule").map(Number).filter(Number.isSafeInteger);
  const [p, k, s] = await Promise.all([
    personen.length ? db.select({ id: user.id, name: anzeigeNameSql, nummer: user.nummer }).from(user).where(inArray(user.id, personen)) : [],
    klassen.length ? db.select({ id: klasse.id, name: klasse.name }).from(klasse).where(inArray(klasse.id, klassen)) : [],
    schulen.length ? db.select({ id: schule.id, name: schule.name, ort: schule.ort }).from(schule).where(inArray(schule.id, schulen)) : [],
  ]);
  for (const x of p) namen.set(`person:${x.id}`, `${x.name} (#${x.nummer})`);
  for (const x of k) namen.set(`klasse:${x.id}`, x.name);
  for (const x of s) namen.set(`schule:${x.id}`, x.ort ? `${x.name}, ${x.ort}` : x.name);
  return namen;
}

/**
 * Etappe 8 (Schul-Filter in Admin → Pläne): zu welchen Schulen jede Zuweisung gehört – Schule: sie selbst,
 * Klasse: deren Schule, Person: Hauptschule und Mitgliedschaften (lib/schul-filter.ts). Schlüssel: Zuweisungs-id.
 */
export async function schulenDerZuweisungen(zeilen: { id: number; zielArt: string; zielId: string }[]): Promise<Map<number, { ids: number[]; name: string | null }>> {
  const klassen = [...new Set(zeilen.filter((z) => z.zielArt === "klasse").map((z) => Number(z.zielId)).filter(Number.isSafeInteger))];
  const personen = [...new Set(zeilen.filter((z) => z.zielArt === "person").map((z) => z.zielId))];
  const [k, p] = await Promise.all([
    klassen.length ? db.select({ id: klasse.id, schuleId: klasse.schuleId }).from(klasse).where(inArray(klasse.id, klassen)) : [],
    schulenJePerson(personen),
  ]);
  const klasseSchule = new Map(k.map((x) => [x.id, x.schuleId]));
  const ids = new Map<number, number[]>();
  for (const z of zeilen) {
    if (z.zielArt === "schule") ids.set(z.id, [Number(z.zielId)].filter(Number.isSafeInteger));
    else if (z.zielArt === "klasse") ids.set(z.id, [klasseSchule.get(Number(z.zielId))].filter((x): x is number => typeof x === "number"));
    else ids.set(z.id, p.get(z.zielId) ?? []);
  }
  const alle = [...new Set([...ids.values()].flat())];
  const namen = new Map(
    (alle.length ? await db.select({ id: schule.id, name: schule.name }).from(schule).where(inArray(schule.id, alle)) : []).map((x) => [x.id, x.name]),
  );
  return new Map([...ids].map(([id, l]) => [id, { ids: l, name: l.length ? (namen.get(l[0]) ?? null) : null }]));
}

/** Alle gerade gültigen Zuweisungen (ohne Ende oder Ende in der Zukunft), neueste zuerst */
export async function gueltigeZuweisungen(grenze = 300): Promise<ZuweisungZeile[]> {
  const jetzt = new Date();
  const zeilen = await db
    .select({
      id: planZuweisung.id,
      planName: plan.name,
      zielArt: planZuweisung.zielArt,
      zielId: planZuweisung.zielId,
      von: planZuweisung.von,
      bis: planZuweisung.bis,
      grund: planZuweisung.grund,
      notiz: planZuweisung.notiz,
    })
    .from(planZuweisung)
    .innerJoin(plan, eq(plan.id, planZuweisung.planId))
    .where(or(isNull(planZuweisung.bis), gt(planZuweisung.bis, jetzt)))
    .orderBy(desc(planZuweisung.erstelltAm), desc(planZuweisung.id))
    .limit(grenze);
  const namen = await zielNamen(zeilen);
  return zeilen.map((z) => ({ ...z, zielArt: z.zielArt as ZielArt, zielName: namen.get(`${z.zielArt}:${z.zielId}`) ?? `(gelöscht: ${z.zielId})` }));
}

/** Gültige Pläne einer Schule (für die Admin-Seite der Schule) */
export async function planDerSchule(schuleId: number) {
  const jetzt = new Date();
  return db
    .select({ id: planZuweisung.id, planName: plan.name, bis: planZuweisung.bis, aktiv: plan.aktiv })
    .from(planZuweisung)
    .innerJoin(plan, eq(plan.id, planZuweisung.planId))
    .where(
      and(
        eq(planZuweisung.zielArt, "schule"),
        eq(planZuweisung.zielId, String(schuleId)),
        sql`${planZuweisung.von} <= ${jetzt}`,
        or(isNull(planZuweisung.bis), gt(planZuweisung.bis, jetzt)),
      ),
    )
    .orderBy(desc(plan.rang));
}

export type CodeZeile = {
  id: number;
  code: string;
  planName: string;
  laufzeitTage: number;
  maxEinloesungen: number;
  eingeloest: number;
  gueltigBis: string | null;
  notiz: string;
  aktiv: boolean;
  erstelltAm: Date;
  wer: { name: string; am: Date }[];
};

/** Einlösecodes, neueste zuerst, mit den Personen, die sie eingelöst haben */
export async function codesListe(grenze = 300): Promise<CodeZeile[]> {
  const zeilen = await db
    .select({
      id: einloeseCode.id,
      code: einloeseCode.code,
      planName: plan.name,
      laufzeitTage: einloeseCode.laufzeitTage,
      maxEinloesungen: einloeseCode.maxEinloesungen,
      eingeloest: einloeseCode.eingeloest,
      gueltigBis: einloeseCode.gueltigBis,
      notiz: einloeseCode.notiz,
      aktiv: einloeseCode.aktiv,
      erstelltAm: einloeseCode.erstelltAm,
    })
    .from(einloeseCode)
    .innerJoin(plan, eq(plan.id, einloeseCode.planId))
    .orderBy(desc(einloeseCode.erstelltAm), desc(einloeseCode.id))
    .limit(grenze);
  const ids = zeilen.filter((z) => z.eingeloest > 0).map((z) => z.id);
  const wer = ids.length
    ? await db
        .select({ codeId: einloesung.codeId, name: anzeigeNameSql, nummer: user.nummer, am: einloesung.am })
        .from(einloesung)
        .innerJoin(user, eq(user.id, einloesung.userId))
        .where(inArray(einloesung.codeId, ids))
        .orderBy(asc(einloesung.am))
    : [];
  return zeilen.map((z) => ({ ...z, wer: wer.filter((w) => w.codeId === z.id).map((w) => ({ name: `${w.name} (#${w.nummer})`, am: w.am })) }));
}

export async function codeAktivSetzen(id: number, aktiv: boolean) {
  const r = await db.update(einloeseCode).set({ aktiv }).where(eq(einloeseCode.id, id)).returning({ code: einloeseCode.code });
  return r[0]?.code ?? null;
}

/** Klassen zur Auswahl beim Zuweisen (ohne Demo-Welten) */
export async function klassenZurAuswahl() {
  return db
    .select({ id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr })
    .from(klasse)
    .where(isNull(klasse.demoWelt))
    .orderBy(asc(klasse.name))
    .limit(2000);
}

/** Schulen zur Auswahl beim Zuweisen: genutzte Schulen (nicht nur im Verzeichnis), dazu eine vorgewählte */
export async function schulenZurAuswahl(dazu?: number | null) {
  return db
    .select({ id: schule.id, name: schule.name, ort: schule.ort })
    .from(schule)
    .where(or(ne(schule.status, "verzeichnis"), eq(schule.offiziell, true), dazu ? eq(schule.id, dazu) : undefined))
    .orderBy(asc(schule.name))
    .limit(2000);
}

/** Gibt es das Ziel? Liefert seinen Namen (für Meldung und Protokoll) oder null */
export async function zielName(art: ZielArt, id: string): Promise<string | null> {
  return (await zielNamen([{ zielArt: art, zielId: id }])).get(`${art}:${id}`) ?? null;
}

/** KI-Monatsbudget einer Schule in Dollar setzen (null = keins); die anderen Einstellungen bleiben */
export async function schulKiBudgetSetzen(schuleId: number, dollar: number | null) {
  // in einem Schritt in der Datenbank zusammenführen, damit gleichzeitige Änderungen anderer Einstellungen nicht verloren gehen
  const teil: SchulEinstellungen = { kiBudgetDollar: dollar };
  const r = await db
    .update(schule)
    .set({ einstellungen: sql`coalesce(${schule.einstellungen}, '{}'::jsonb) || ${JSON.stringify(teil)}::jsonb` })
    .where(eq(schule.id, schuleId))
    .returning({ id: schule.id });
  return r.length > 0;
}
