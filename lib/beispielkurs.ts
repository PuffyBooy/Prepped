import "server-only";
/**
 * Beispielkurs für Lehrkräfte: ein Übungskurs mit erfundenen Schüler:innen, Aufgabenblättern, Abgaben, einer Frage,
 * einer Prüfung und einer Mitteilung – zum gefahrlosen Ausprobieren. Technisch eine „Welt“ wie die Demo (lib/demo.ts),
 * aber mit beispiel = true: gehört einer echten Lehrkraft, läuft nicht ab und wird mit einem Klick gelöscht.
 * Die erfundenen Schüler:innen haben kein Passwort (können sich nicht anmelden) und tauchen in Admin-Listen nicht auf.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { abgabe, abgabeFrage, aufgabenblatt, demoWelt, klasse, klassenMitglied, kurs, kursKlasse, kursLehrkraft, kursMitteilung, kursThema, pruefung, user } from "@/lib/db/schema";
import { aufgabenZerlegen, bonusZerlegen } from "@/lib/aufgaben-parser";
import { alsSystem } from "@/lib/db/rls";
import { DEMO_MAIL_DOMAIN, demoStoff, MITSCHUELER, tagPlus, weltLoeschen } from "@/lib/demo";
import { verschluesseln } from "@/lib/geheim";
import { neuerCode } from "@/lib/klassen";
import { benutzernameSchluessel } from "@/lib/passwort";

/** Noch zwei erfundene Namen dazu, damit die Übersicht nach einer echten Klasse aussieht */
const SCHUELER = [...MITSCHUELER, ["Anna", "Berger"], ["Jonas", "Lechner"]] as const;

/** Der Beispielkurs dieser Lehrkraft (oder null) */
export async function beispielkursVon(lehrerId: string): Promise<{ welt: number; kursId: number } | null> {
  const [z] = await db
    .select({ welt: demoWelt.id, kursId: kurs.id })
    .from(demoWelt)
    .innerJoin(kurs, eq(kurs.demoWelt, demoWelt.id))
    .where(and(eq(demoWelt.beispiel, true), eq(demoWelt.lehrerId, lehrerId)));
  return z ?? null;
}

/** Ist dieser Kurs ein Beispielkurs? */
export async function istBeispielkurs(kursId: number) {
  const [z] = await db.select({ b: demoWelt.beispiel }).from(kurs).innerJoin(demoWelt, eq(demoWelt.id, kurs.demoWelt)).where(eq(kurs.id, kursId));
  return Boolean(z?.b);
}

/** Beispielkurs anlegen (gibt es schon einen, wird der zurückgegeben). Liefert die Kurs-id. */
export function beispielkursAnlegen(lehrerId: string): Promise<number> {
  return alsSystem(async () => {
    const da = await beispielkursVon(lehrerId);
    if (da) return da.kursId;
    const { fach, fachName, themen } = await demoStoff({ nurDemo: false });
    const kennung = randomBytes(4).toString("hex");
    return db.transaction(async (tx) => {
      const ids = SCHUELER.map(() => randomUUID());
      const [w] = await tx
        .insert(demoWelt)
        .values({
          lehrerId,
          schuelerId: ids[0],
          // niemand meldet sich mit den erfundenen Accounts an – das Passwort ist nur ein Platzhalter
          passwort: verschluesseln(randomBytes(18).toString("base64url")),
          bis: new Date(Date.now() + 10 * 365 * 86_400_000),
          beispiel: true,
        })
        .returning({ id: demoWelt.id });
      const welt = w.id;
      await tx.insert(user).values(
        SCHUELER.map(([vorname, nachname], i) => {
          const name = `beispiel-${kennung}-${vorname.toLowerCase()}`;
          return { id: ids[i], name, email: `${name}@${DEMO_MAIL_DOMAIN}`, emailVerified: true, username: name, displayUsername: name, benutzernameSchluessel: benutzernameSchluessel(name), role: "mitglied", vorname, nachname, demoWelt: welt };
        }),
      );

      const [k] = await tx.insert(klasse).values({ name: "Beispielklasse", schuljahr: "Beispiel", stufe: 7, code: neuerCode(), demoWelt: welt }).returning({ id: klasse.id });
      await tx.insert(klassenMitglied).values([{ klasseId: k.id, userId: lehrerId, rolle: "lehrkraft" }, ...ids.map((id) => ({ klasseId: k.id, userId: id, rolle: "schueler" }))]);
      const [ku] = await tx.insert(kurs).values({ fach, name: "Beispielkurs", erstelltVon: lehrerId, demoWelt: welt }).returning({ id: kurs.id });
      await tx.insert(kursKlasse).values({ kursId: ku.id, klasseId: k.id });
      await tx.insert(kursLehrkraft).values({ kursId: ku.id, userId: lehrerId });
      if (themen.length) await tx.insert(kursThema).values(themen.map((t) => ({ kursId: ku.id, themaId: t.id })));

      await tx.insert(pruefung).values({ fach, art: "Test", titel: `Test ${fachName}`, datum: tagPlus(12), themen: themen.slice(0, 2).map((t) => t.slug), kursId: ku.id, erstelltVon: lehrerId });

      // zwei Blätter: eines läuft noch (unterschiedlich weit), eines ist vorbei (fast alle fertig, einer verspätet)
      const blaetter = [
        { titel: "Hausübung 1", eingabe: "1.2 1.3a-c 1.5 1.7 1.8 1.10", frist: new Date(Date.now() - 3 * 86_400_000), voll: true, bonus: [] as { belohnung: string; eingabe: string }[] },
        // mit freiwilligen Beispielen für ein Plus (gold in der Tabelle)
        { titel: "Hausübung 2", eingabe: "2.14a b 2.15 2.16a-c 2.17 2.18 2.19 2.21", frist: new Date(Date.now() + 4 * 86_400_000), voll: false, bonus: [{ belohnung: "Plus", eingabe: "2.24 2.25" }] },
      ];
      for (const bl of blaetter) {
        const beispiele = aufgabenZerlegen(bl.eingabe).beispiele;
        const bonus = bonusZerlegen(bl.bonus, beispiele.map((b) => b.id)).gruppen;
        const [blatt] = await tx
          .insert(aufgabenblatt)
          .values({ klasseId: k.id, kursId: ku.id, titel: bl.titel, eingabe: bl.eingabe, beispiele, bonus, frist: bl.frist, erstelltVon: lehrerId })
          .returning({ id: aufgabenblatt.id });
        const zeilen: { blattId: number; userId: string; beispiel: string; verspaetet?: boolean }[] = [];
        ids.forEach((id, i) => {
          const anzahl = bl.voll ? (i === ids.length - 1 ? beispiele.length - 3 : beispiele.length) : Math.max(0, beispiele.length - i);
          beispiele.slice(0, anzahl).forEach((b, j) => zeilen.push({ blattId: blatt.id, userId: id, beispiel: b.id, verspaetet: bl.voll && i === 2 && j === anzahl - 1 }));
        });
        // die zwei Fleißigsten haben auch den Bonus
        for (const g of bonus) for (const id of ids.slice(0, 2)) for (const b of g.beispiele) zeilen.push({ blattId: blatt.id, userId: id, beispiel: b.id });
        if (zeilen.length) await tx.insert(abgabe).values(zeilen);
        // eine offene Frage zu einem Beispiel (Beispiele mit Unterpunkten zählen als eines)
        const zuFragen = beispiele[Math.min(2, beispiele.length - 1)];
        if (!bl.voll && zuFragen) await tx.insert(abgabeFrage).values({ blattId: blatt.id, userId: ids[0], beispiel: zuFragen.id, text: "Wie kommt man bei diesem Beispiel auf den zweiten Schritt?" });
      }

      await tx.insert(kursMitteilung).values({ kursId: ku.id, text: "Willkommen im Beispielkurs! Hier kannst du alles ausprobieren – die Schüler:innen sind erfunden.", vonId: lehrerId });
      return ku.id;
    });
  });
}

/** Beispielkurs löschen (samt erfundener Schüler:innen, Klasse, Blättern, Abgaben) */
export async function beispielkursLoeschen(lehrerId: string) {
  const da = await beispielkursVon(lehrerId);
  if (da) await alsSystem(() => weltLoeschen([da.welt]));
}
