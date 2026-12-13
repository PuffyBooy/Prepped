import "server-only";
import path from "node:path";
import { cache } from "react";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kursLehrkraft, mitschrift, user } from "@/lib/db/schema";
import { darfKurs, kurseDerLehrkraft, kursLesen } from "@/lib/kurse";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mitKennzeichen } from "@/lib/kennzeichen";
import { mailAnLehrkraft, mailEinreichungEntschieden } from "@/lib/mail-vorlagen";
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
  return offeneZaehlen(ich.rolle, ich.id);
}

/** pro Anfrage einmal (Kopfzeile, Admin-Menü und Seite zählen dasselbe) */
const offeneZaehlen = cache(async (rolle: AktuellerNutzer["rolle"], userId: string): Promise<number> => {
  if (rolle === "admin") {
    const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(mitschrift).where(eq(mitschrift.status, "neu"));
    return z?.n ?? 0;
  }
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(mitschrift)
    .innerJoin(kursLehrkraft, and(eq(kursLehrkraft.kursId, mitschrift.kursId), eq(kursLehrkraft.userId, userId)))
    .where(eq(mitschrift.status, "neu"));
  return z?.n ?? 0;
});

/** Mail an alle Lehrkräfte eines Kurses (mit echter E-Mail-Adresse). absaetze[0] steht nach „Hallo …,“ (klein anfangen). */
export async function anKursLehrkraefte(
  kursId: number,
  m: {
    betreff: (kurs: string) => string;
    ueberzeile: (kurs: string) => string;
    titel: string;
    absaetze: (kurs: string) => string[];
    fakten?: [string, string][];
    zitat?: string;
    knopf: string;
    pfad: string;
    art: string;
    /** englische Fassung (für Lehrkräfte, die Englisch gewählt haben) */
    en?: {
      betreff: (kurs: string) => string;
      ueberzeile: (kurs: string) => string;
      titel: string;
      absaetze: (kurs: string) => string[];
      fakten?: [string, string][];
      knopf: string;
    };
  },
) {
  const k = await kursLesen(kursId);
  const kursName = k?.anzeige ?? "deinem Kurs";
  const kursEn = k?.anzeige ?? "your course";
  const lk = await db
    .select({ email: user.email, name: nameSql })
    .from(kursLehrkraft)
    .innerJoin(user, eq(user.id, kursLehrkraft.userId))
    .where(eq(kursLehrkraft.kursId, kursId));
  const link = mitKennzeichen(await seitenUrl(m.pfad), { quelle: "email", medium: "benachrichtigung", kampagne: "einreichung_lehrkraft" });
  for (const l of lk) {
    if (!l.email || istPlatzhalterEmail(l.email)) continue;
    await mailEinreihen(
      l.email,
      mailAnLehrkraft({
        name: l.name,
        betreff: m.betreff(kursName),
        ueberzeile: m.ueberzeile(kursName),
        titel: m.titel,
        absaetze: m.absaetze(kursName),
        fakten: m.fakten,
        zitat: m.zitat,
        knopf: [m.knopf, link],
        en: m.en && {
          betreff: m.en.betreff(kursEn),
          ueberzeile: m.en.ueberzeile(kursEn),
          titel: m.en.titel,
          absaetze: m.en.absaetze(kursEn),
          fakten: m.en.fakten,
          knopf: m.en.knopf,
        },
      }),
      m.art,
    );
  }
}

/** Mail an die Lehrkräfte eines Kurses: neue Einreichung */
export async function lehrkraefteBenachrichtigen(kursId: number, von: string, dateiname: string, notiz: string) {
  await anKursLehrkraefte(kursId, {
    betreff: (kurs) => `${von} hat etwas für ${kurs} hochgeladen`,
    ueberzeile: (kurs) => `Einreichung · ${kurs}`,
    titel: "Neue Einreichung.",
    absaetze: (kurs) => [`${von} hat in ${kurs} eine Datei hochgeladen. Du kannst sie annehmen (dann landet sie in deiner Mediathek) oder ablehnen.`],
    fakten: [["Datei", dateiname], ...(notiz ? ([["Notiz", notiz]] as [string, string][]) : [])],
    knopf: "Einreichung ansehen",
    pfad: "/unterricht/einreichungen",
    art: "einreichung",
    en: {
      betreff: (kurs) => `${von} uploaded something for ${kurs}`,
      ueberzeile: (kurs) => `Submission · ${kurs}`,
      titel: "New submission.",
      absaetze: (kurs) => [`${von} uploaded a file in ${kurs}. You can accept it (then it goes into your media library) or decline it.`],
      fakten: [["File", dateiname], ...(notiz ? ([["Note", notiz]] as [string, string][]) : [])],
      knopf: "View submission",
    },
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
    mailEinreichungEntschieden({ name: u.name, dateiname, angenommen, antwort, url: mitKennzeichen(await seitenUrl("/mitschriften"), { quelle: "email", medium: "benachrichtigung", kampagne: "einreichung" }) }),
    "einreichung-entschieden",
  );
}
