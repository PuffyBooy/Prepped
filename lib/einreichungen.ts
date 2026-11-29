import "server-only";
import path from "node:path";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kursLehrkraft, mitschrift, user } from "@/lib/db/schema";
import { darfKurs, kurseDerLehrkraft, kursLesen } from "@/lib/kurse";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailBauen } from "@/lib/mail-vorlagen";
import { materialAusDatei, materialLesen } from "@/lib/material";
import { verkleinernEinreihen } from "@/lib/verkleinern";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { istPlatzhalterEmail } from "@/lib/passwort";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Einreichungen: Schüler laden Mitschriften, Arbeitsblätter, GoodNotes … für einen Kurs hoch. Die Lehrkräfte des
 * Kurses (und der Admin) prüfen sie: annehmen (→ kommt als Material in die Bibliothek der Lehrkraft) oder ablehnen.
 */

const nameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

export async function darfEinreichung(ich: AktuellerNutzer, m: { kursId: number | null }) {
  if (ich.rolle === "admin") return true;
  return ich.rolle === "lehrkraft" && m.kursId !== null && (await darfKurs(ich, m.kursId));
}

export type Einreichung = {
  id: number;
  autor: string;
  kursId: number | null;
  kurs: string;
  dateiname: string;
  groesse: number;
  notiz: string;
  status: string;
  antwort: string;
  erstelltAm: Date;
};

/** Einreichungen für die Kurse dieser Lehrkraft (Admin: alle) */
export async function einreichungenFuerLehrkraft(ich: AktuellerNutzer, fachNamen?: Map<string, string>): Promise<Einreichung[]> {
  const kurse = await kurseDerLehrkraft(ich, fachNamen);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const ids = kurse.map((k) => k.id);
  if (ich.rolle !== "admin" && ids.length === 0) return [];
  const zeilen = await db
    .select({ m: mitschrift, autor: nameSql })
    .from(mitschrift)
    .leftJoin(user, eq(user.id, mitschrift.userId))
    .where(ich.rolle === "admin" ? undefined : inArray(mitschrift.kursId, ids))
    .orderBy(desc(mitschrift.erstelltAm))
    .limit(300);
  return zeilen.map(({ m, autor }) => ({
    id: m.id,
    autor: autor ?? "gelöschter Nutzer",
    kursId: m.kursId,
    kurs: m.kursId ? (kursName.get(m.kursId) ?? `Kurs ${m.kursId}`) : "an den Admin",
    dateiname: m.dateiname,
    groesse: m.groesse,
    notiz: m.notiz,
    status: m.status,
    antwort: m.antwort,
    erstelltAm: m.erstelltAm,
  }));
}

export async function offeneEinreichungen(ich: AktuellerNutzer) {
  if (ich.rolle === "admin") {
    const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(mitschrift).where(eq(mitschrift.status, "neu"));
    return z?.n ?? 0;
  }
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(mitschrift)
    .innerJoin(kursLehrkraft, and(eq(kursLehrkraft.kursId, mitschrift.kursId), eq(kursLehrkraft.userId, ich.id)))
    .where(eq(mitschrift.status, "neu"));
  return z?.n ?? 0;
}

/** Mail an alle Lehrkräfte eines Kurses (mit echter E-Mail-Adresse) */
export async function anKursLehrkraefte(
  kursId: number,
  m: { betreff: (kurs: string) => string; titel: string; absaetze: (kurs: string) => string[]; knopf: string; pfad: string; art: string },
) {
  const k = await kursLesen(kursId);
  const kursName = k?.anzeige ?? "deinem Kurs";
  const lk = await db
    .select({ email: user.email, name: nameSql })
    .from(kursLehrkraft)
    .innerJoin(user, eq(user.id, kursLehrkraft.userId))
    .where(eq(kursLehrkraft.kursId, kursId));
  const link = await seitenUrl(m.pfad);
  for (const l of lk) {
    if (!l.email || istPlatzhalterEmail(l.email)) continue;
    await mailEinreihen(
      l.email,
      mailBauen({ betreff: m.betreff(kursName), vorschau: m.absaetze(kursName)[0], ueberzeile: kursName, titel: m.titel, absaetze: [`Hallo ${l.name},`, ...m.absaetze(kursName)], knopf: [m.knopf, link] }),
      m.art,
    );
  }
}

/** Mail an die Lehrkräfte eines Kurses: neue Einreichung */
export async function lehrkraefteBenachrichtigen(kursId: number, von: string, dateiname: string, notiz: string) {
  await anKursLehrkraefte(kursId, {
    betreff: (kurs) => `Neue Einreichung in ${kurs}`,
    titel: "Neue Einreichung",
    absaetze: (kurs) => [
      `${von} hat in ${kurs} „${dateiname}“ hochgeladen.${notiz ? `\n\nNotiz: ${notiz}` : ""}`,
      "Du kannst die Datei ansehen und annehmen (sie kommt dann in deine Mediathek) oder ablehnen.",
    ],
    knopf: "Einreichungen ansehen",
    pfad: "/unterricht/einreichungen",
    art: "einreichung",
  });
}

/** Annehmen: Datei als Material übernehmen (Kopie), Status setzen, Person benachrichtigen */
export async function einreichungAnnehmen(ich: AktuellerNutzer, id: number, themaId: string | null, antwort: string) {
  const [m] = await db.select().from(mitschrift).where(eq(mitschrift.id, id));
  if (!m) return null;
  const materialId = await materialAusDatei(ich, path.join(UPLOAD_ORDNER, path.basename(m.datei)), {
    dateiname: m.dateiname,
    titel: m.dateiname.replace(/\.[^.]+$/, ""),
    themaId,
    herkunftMitschriftId: m.id,
  });
  // Fotos und Videos später verkleinern (lib/verkleinern.ts)
  const neu = await materialLesen(materialId);
  if (neu?.datei && neu.verkleinernStatus === "") await verkleinernEinreihen(neu.datei).catch(() => {});
  await db.update(mitschrift).set({ status: "verarbeitet", antwort, geprueftVon: ich.id, geprueftAm: new Date() }).where(eq(mitschrift.id, id));
  await entscheidungMailen(m.userId, m.dateiname, true, antwort);
  return materialId;
}

export async function einreichungAblehnen(ich: AktuellerNutzer, id: number, antwort: string) {
  const [m] = await db.select().from(mitschrift).where(eq(mitschrift.id, id));
  if (!m) return;
  await db.update(mitschrift).set({ status: "abgelehnt", antwort, geprueftVon: ich.id, geprueftAm: new Date() }).where(eq(mitschrift.id, id));
  await entscheidungMailen(m.userId, m.dateiname, false, antwort);
}

async function entscheidungMailen(userId: string | null, dateiname: string, angenommen: boolean, antwort: string) {
  if (!userId) return;
  const [u] = await db.select({ email: user.email, name: nameSql }).from(user).where(eq(user.id, userId));
  if (!u?.email || istPlatzhalterEmail(u.email)) return;
  await mailEinreihen(
    u.email,
    mailBauen({
      betreff: angenommen ? `Danke! „${dateiname}“ wurde angenommen` : `„${dateiname}“ wurde nicht übernommen`,
      ueberzeile: "Einreichung",
      titel: angenommen ? "Deine Einreichung wurde angenommen" : "Deine Einreichung wurde nicht übernommen",
      absaetze: [
        `Hallo ${u.name},`,
        angenommen
          ? `deine Lehrkraft hat „${dateiname}“ angenommen. Daraus kann jetzt Lernstoff für alle entstehen. Danke!`
          : `deine Lehrkraft hat „${dateiname}“ nicht übernommen.`,
      ],
      hinweis: antwort ? [`Nachricht: ${antwort}`, angenommen ? "erfolg" : "info"] : undefined,
      knopf: ["Meine Uploads ansehen", await seitenUrl("/mitschriften")],
    }),
    "einreichung-entschieden",
  );
}
