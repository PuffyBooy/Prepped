import "server-only";
import { and, eq, gt, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { blattLesen, blattUebersicht } from "@/lib/abgaben";
import { db } from "@/lib/db";
import { aufgabenblatt, erinnerungVersand, kursLehrkraft, mailAbmeldung, pruefung, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { fachNamen, themaLesen } from "@/lib/inhalte";
import { kursLesen, kursSchueler } from "@/lib/kurse";
import { adminBenachrichtigen, mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailAbgabeBald, mailLehrkraftPruefung, mailPruefungBald } from "@/lib/mail-vorlagen";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";
import { heuteInWien, ZEITZONE } from "@/lib/zeit";
import { alsSystem } from "@/lib/db/rls";
import { klassenDerPruefungen } from "@/lib/pruefungen";

/**
 * Erinnerungen per Mail (laufen regelmäßig im Hintergrund, siehe lib/zeitplan.ts):
 * - Schüler: 7, 3 und 1 Tag vor einer Prüfung ihres Kurses, mit dem Stoff
 * - Schüler: 1 Tag vor dem Ende einer Abgabefrist, wenn noch nicht genug abgehakt ist
 * - Lehrkräfte: 14 und 7 Tage vor einer Prüfung ihres Kurses, mit dem Stand des Stoffs
 * - Admin: 14 und 7 Tage vorher, wenn zu einer Prüfung noch Stoff fehlt (Ereignis „termine“)
 * Jede Erinnerung geht nur einmal (Tabelle erinnerung_versand). Verschickt wird nur zwischen 7 und 20 Uhr.
 * Jede Person kann Erinnerungen unter „Mein Konto“ abbestellen (Tabelle mail_abmeldung).
 */

export const ERINNERUNG_ARTEN = {
  pruefung: { name: "Prüfungen", hilfe: "7, 3 und 1 Tag vor einer Schularbeit oder einem Test, mit dem Stoff" },
  abgabe: { name: "Abgaben", hilfe: "1 Tag vor dem Ende einer Abgabefrist, wenn noch Beispiele fehlen" },
  lehrkraft: { name: "Prüfungen meiner Kurse (Lehrkräfte)", hilfe: "14 und 7 Tage vorher, mit dem Stand des Stoffs" },
  mitteilung: { name: "Mitteilungen aus meinen Kursen", hilfe: "wenn eine Lehrkraft eine Nachricht an den Kurs auch per Mail schickt" },
} as const;
export type ErinnerungArt = keyof typeof ERINNERUNG_ARTEN;

export const STUFEN_SCHUELER = [7, 3, 1];
export const STUFEN_LEHRKRAFT = [14, 7];

/* ------------------------------ Einstellungen ------------------------------ */

export type ErinnerungEinstellungen = Record<ErinnerungArt, boolean>;
const SCHLUESSEL = "erinnerungen";

export async function erinnerungEinstellungenLesen(): Promise<ErinnerungEinstellungen> {
  let roh: Partial<ErinnerungEinstellungen> = {};
  try {
    roh = JSON.parse((await lesen(SCHLUESSEL)) ?? "{}");
  } catch {}
  return { pruefung: roh.pruefung ?? true, abgabe: roh.abgabe ?? true, lehrkraft: roh.lehrkraft ?? true, mitteilung: roh.mitteilung ?? true };
}

export async function erinnerungEinstellungenSpeichern(e: ErinnerungEinstellungen) {
  await schreiben(SCHLUESSEL, JSON.stringify(e));
}

/* ------------------------------ Abmeldung ------------------------------ */

export async function abmeldungenLesen(userId: string): Promise<Set<string>> {
  const z = await db.select({ art: mailAbmeldung.art }).from(mailAbmeldung).where(eq(mailAbmeldung.userId, userId));
  return new Set(z.map((x) => x.art));
}

export async function abmeldungSetzen(userId: string, art: ErinnerungArt, abgemeldet: boolean) {
  if (abgemeldet) await db.insert(mailAbmeldung).values({ userId, art }).onConflictDoNothing();
  else await db.delete(mailAbmeldung).where(and(eq(mailAbmeldung.userId, userId), eq(mailAbmeldung.art, art)));
}

/** Systemarbeit: läuft ohne RLS-Einschränkung (siehe lib/db/rls.ts), egal wer sie anstößt. */
export function abgemeldet(art: ErinnerungArt, userIds: string[]): Promise<Set<string>> {
  return alsSystem(() => abgemeldetIntern(art, userIds));
}

async function abgemeldetIntern(art: ErinnerungArt, userIds: string[]): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const z = await db
    .select({ id: mailAbmeldung.userId })
    .from(mailAbmeldung)
    .where(and(eq(mailAbmeldung.art, art), inArray(mailAbmeldung.userId, userIds)));
  return new Set(z.map((x) => x.id));
}

/* ------------------------------ Hilfen ------------------------------ */

/** Ganze Tage von heute bis zum Datum (beides JJJJ-MM-TT) */
export function tageBis(datum: string, heute: string) {
  return Math.round((Date.parse(`${datum}T00:00:00Z`) - Date.parse(`${heute}T00:00:00Z`)) / 86_400_000);
}

/** Welche Stufe ist dran? Bei 5 Tagen vor der Prüfung und Stufen 7/3/1 → 7 (falls die verpasst wurde, kommt sie jetzt). */
export function stufeFuer(tage: number, stufen: number[]): number | null {
  const s = [...stufen].sort((a, b) => b - a);
  for (const [i, x] of s.entries()) if (tage <= x && tage > (s[i + 1] ?? 0)) return x;
  return null;
}

export function datumLang(datum: string) {
  return new Date(`${datum}T12:00:00Z`).toLocaleDateString("de-AT", { timeZone: ZEITZONE, weekday: "long", day: "numeric", month: "long" });
}

/** Nur einmal: trägt die Erinnerung ein und gibt true zurück, wenn sie neu ist */
async function einmal(art: string, bezugId: number, userId: string, stufe: string) {
  const z = await db.insert(erinnerungVersand).values({ art, bezugId, userId, stufe }).onConflictDoNothing().returning({ id: erinnerungVersand.id });
  return z.length > 0;
}

const nameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

export async function empfaenger(userIds: string[]) {
  if (!userIds.length) return [];
  const z = await db.select({ id: user.id, email: user.email, name: nameSql, gesperrt: user.banned }).from(user).where(inArray(user.id, userIds));
  return z.filter((u) => u.email && !istPlatzhalterEmail(u.email) && !u.gesperrt);
}

/** Stoff einer Prüfung mit der Zahl der freigegebenen Seiten. Prüfungen speichern die Themen als Ordnernamen im Fach. */
async function stoffStand(pruefungFach: string, themen: string[]) {
  const aus: { titel: string; seiten: number }[] = [];
  for (const eintrag of themen) {
    const id = eintrag.includes("/") ? eintrag : `${pruefungFach}/${eintrag}`;
    const [fach, slug] = id.split("/");
    const t = fach && slug ? await themaLesen(fach, slug, { auchUnsichtbare: true }) : null;
    aus.push({ titel: t?.titel ?? id, seiten: t && t.sichtbar ? t.bereiche.filter((b) => b.sichtbar).length : 0 });
  }
  return aus;
}

/* ------------------------------ Verschicken ------------------------------ */

export type Ergebnis = { schueler: number; lehrkraefte: number; admin: number; abgaben: number };

/** Alle fälligen Erinnerungen verschicken. Mit `immer` auch außerhalb von 7–20 Uhr (für Tests im Admin). */
/** Systemarbeit: läuft ohne RLS-Einschränkung (siehe lib/db/rls.ts), egal wer sie anstößt. */
export function erinnerungenVerschicken(...args: Parameters<typeof erinnerungenVerschickenIntern>): Promise<Ergebnis> {
  return alsSystem(() => erinnerungenVerschickenIntern(...args));
}

async function erinnerungenVerschickenIntern({ immer = false } = {}): Promise<Ergebnis> {
  const ergebnis: Ergebnis = { schueler: 0, lehrkraefte: 0, admin: 0, abgaben: 0 };
  if (!(await mailBereit())) return ergebnis;
  const stunde = Number(new Date().toLocaleString("en-GB", { timeZone: ZEITZONE, hour: "2-digit", hour12: false }));
  if (!immer && (stunde < 7 || stunde >= 20)) return ergebnis;

  const e = await erinnerungEinstellungenLesen();
  const heute = heuteInWien();
  const namen = await fachNamen();
  const bis = new Date(Date.parse(`${heute}T00:00:00Z`) + 15 * 86_400_000).toISOString().slice(0, 10);

  if (e.pruefung || e.lehrkraft) {
    const pruefungen = await db
      .select()
      .from(pruefung)
      .where(
        and(
          isNotNull(pruefung.kursId),
          gt(pruefung.datum, heute),
          lte(pruefung.datum, bis),
          sql`not exists (select 1 from kurs k where k.id = ${pruefung.kursId} and k.demo_welt is not null)`,
        ),
      );
    for (const p of pruefungen) {
      const kurs = p.kursId ? await kursLesen(p.kursId, namen) : null;
      if (!kurs) continue;
      const tage = tageBis(p.datum, heute);
      const datumText = datumLang(p.datum);

      // Schüler
      const s = e.pruefung ? stufeFuer(tage, STUFEN_SCHUELER) : null;
      if (s !== null) {
        // Prüfung nur für bestimmte Klassen des Kurses? Dann nur deren Schüler
        const nurKlassen = new Set((await klassenDerPruefungen([p.id])).get(p.id)?.map((k) => k.id) ?? []);
        const ids = [...new Set((await kursSchueler(kurs.id)).filter((x) => !nurKlassen.size || nurKlassen.has(x.klasseId)).map((x) => x.userId))];
        const aus = await abgemeldet("pruefung", ids);
        const themen = (await stoffStand(p.fach, p.themen)).map((t) => t.titel);
        const url = await seitenUrl(`/pruefungen/${p.id}`);
        const abmelden = await seitenUrl("/konto#erinnerungen");
        for (const u of await empfaenger(ids.filter((id) => !aus.has(id)))) {
          if (!(await einmal("pruefung", p.id, u.id, String(s)))) continue;
          await mailEinreihen(
            u.email,
            mailPruefungBald({ name: u.name, art: p.art, titel: p.titel, kurs: kurs.anzeige, datumText, tage, themen, notiz: p.notiz, url, abmeldenUrl: abmelden }),
            "erinnerung-pruefung",
          );
          ergebnis.schueler++;
        }
      }

      // Lehrkräfte und Admin
      const l = stufeFuer(tage, STUFEN_LEHRKRAFT);
      if (l !== null) {
        const stand = await stoffStand(p.fach, p.themen);
        const fehlt = stand.length === 0 || stand.some((t) => t.seiten === 0);
        const url = await seitenUrl(`/unterricht/kurs/${kurs.id}#pruefungen`);
        if (e.lehrkraft) {
          const ids = (await db.select({ id: kursLehrkraft.userId }).from(kursLehrkraft).where(eq(kursLehrkraft.kursId, kurs.id))).map((x) => x.id);
          const aus = await abgemeldet("lehrkraft", ids);
          for (const u of await empfaenger(ids.filter((id) => !aus.has(id)))) {
            if (!(await einmal("lehrkraft", p.id, u.id, String(l)))) continue;
            await mailEinreihen(
              u.email,
              mailLehrkraftPruefung({ name: u.name, art: p.art, titel: p.titel, kurs: kurs.anzeige, datumText, tage, themen: stand, url, abmeldenUrl: await seitenUrl("/konto#erinnerungen") }),
              "erinnerung-lehrkraft",
            );
            ergebnis.lehrkraefte++;
          }
        }
        if (fehlt && (await einmal("admin", p.id, "", String(l)))) {
          await adminBenachrichtigen(
            "termine",
            `Stoff fehlt: ${p.titel} in ${tage} Tagen (${kurs.anzeige})`,
            `${p.art} „${p.titel}“ in ${kurs.anzeige} ist am ${datumText}.\n\n${
              stand.length === 0 ? "Es ist noch kein Stoff zugeordnet." : `Ohne freigegebene Seiten: ${stand.filter((t) => t.seiten === 0).map((t) => t.titel).join(", ")}.`
            }\n\nLehrkraft: ${kurs.lehrkraefte.map((x) => x.name).join(", ") || "–"}`,
            { text: "Kurs ansehen", pfad: `/unterricht/kurs/${kurs.id}#pruefungen` },
          );
          ergebnis.admin++;
        }
      }
    }
  }

  if (e.abgabe) {
    const jetzt = new Date();
    const blaetter = await db
      .select({ id: aufgabenblatt.id })
      .from(aufgabenblatt)
      .where(and(eq(aufgabenblatt.archiviert, false), gt(aufgabenblatt.frist, jetzt), lte(aufgabenblatt.frist, new Date(jetzt.getTime() + 24 * 3_600_000))));
    for (const { id } of blaetter) {
      const blatt = await blattLesen(id);
      if (!blatt?.frist || blatt.beispiele.length === 0) continue;
      const { zeilen } = await blattUebersicht(blatt);
      const offen = zeilen.filter((z) => !z.stand.erfuellt);
      const aus = await abgemeldet("abgabe", offen.map((z) => z.userId));
      const kurs = blatt.kursId ? await kursLesen(blatt.kursId, namen) : null;
      const tag = blatt.frist.toLocaleDateString("de-AT", { timeZone: ZEITZONE, weekday: "long" });
      const uhr = blatt.frist.toLocaleTimeString("de-AT", { timeZone: ZEITZONE, hour: "2-digit", minute: "2-digit" });
      const fristText = `${blatt.frist.toLocaleDateString("sv-SE", { timeZone: ZEITZONE }) === heute ? "heute" : `am ${tag}`} um ${uhr} Uhr`;
      const url = await seitenUrl(`/abgaben/${blatt.id}`);
      const mails = await empfaenger(offen.filter((z) => !aus.has(z.userId)).map((z) => z.userId));
      for (const u of mails) {
        const z = offen.find((x) => x.userId === u.id)!;
        if (!(await einmal("abgabe", blatt.id, u.id, "1"))) continue;
        await mailEinreihen(
          u.email,
          mailAbgabeBald({ name: u.name, titel: blatt.titel, kurs: kurs?.anzeige ?? "", fristText, erledigt: z.stand.erledigt, noetig: z.stand.noetig, url, abmeldenUrl: await seitenUrl("/konto#erinnerungen") }),
          "erinnerung-abgabe",
        );
        ergebnis.abgaben++;
      }
    }
  }

  const summe = ergebnis.schueler + ergebnis.lehrkraefte + ergebnis.admin + ergebnis.abgaben;
  if (summe > 0) {
    await protokollieren(
      "info",
      "mail",
      `Erinnerungen verschickt: ${ergebnis.schueler} an Schüler (Prüfungen), ${ergebnis.abgaben} an Schüler (Abgaben), ${ergebnis.lehrkraefte} an Lehrkräfte, ${ergebnis.admin} an den Admin`,
    );
  }
  return ergebnis;
}

/** Alte Einträge (älter als 60 Tage) löschen */
export async function erinnerungenAufraeumen() {
  await db.delete(erinnerungVersand).where(lte(erinnerungVersand.gesendetAm, sql`now() - interval '60 days'`));
}

/** Für die Termine-Übersicht: welche Erinnerungen zu einer Prüfung schon rausgingen */
export async function versandZuPruefungen(ids: number[]) {
  if (!ids.length) return new Map<number, number>();
  const z = await db
    .select({ id: erinnerungVersand.bezugId, n: sql<number>`count(*)::int` })
    .from(erinnerungVersand)
    .where(and(eq(erinnerungVersand.art, "pruefung"), inArray(erinnerungVersand.bezugId, ids), gte(erinnerungVersand.gesendetAm, sql`now() - interval '30 days'`)))
    .groupBy(erinnerungVersand.bezugId);
  return new Map(z.map((x) => [x.id, x.n]));
}
