"use server";
import { demoGesperrt } from "@/lib/session";
/**
 * Server-Funktionen für Lehrkräfte (Klassen, Schüler, Aufgabenblätter).
 * JEDE Funktion prüft zuerst lehrkraftPflicht() und dann darfKlasse() für genau diese Klasse.
 */
import { nutzerSuchen, type NutzerTreffer } from "@/lib/nutzer-suche";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { blattAendern, blattAnlegen, blattLesen, blattLoeschen, darfBlatt, frageBeantwortetSetzen, type BlattDaten } from "@/lib/abgaben";
import { darfKurs, kurseDerLehrkraft } from "@/lib/kurse";
import { einladungMitMail } from "@/lib/einladung-verschicken";
import { einladungWiderrufen, qrSvg } from "@/lib/einladungen";
import {
  codeErneuern,
  darfKlasse,
  klasseAendern,
  gleichnamigeKlasse,
  klasseAnlegen,
  klasseLoeschen,
  lehrkraftHinzufuegen,
  mitgliedEntfernen,
  schuelerAnlegen,
  schuelerPasswortNeu,
  schuljahrWechseln,
} from "@/lib/klassen";
import { db } from "@/lib/db";
import { einladung, klasse, user } from "@/lib/db/schema";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { zugangMailSchicken } from "@/lib/konto-mails";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailBauen } from "@/lib/mail-vorlagen";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { lehrkraftPflicht, type AktuellerNutzer } from "@/lib/session";
import { wienZuDate } from "@/lib/zeit";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { pruefeAuswahl, pruefeFormular, pruefeText, pruefeTexte, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText as sichererFehlerText, NutzerFehler } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";

export type Ergebnis = { ok: boolean; text: string; passwoerter?: { name: string; passwort: string }[] };

async function klassePruefen(klasseId: number) {
  const ich = await lehrkraftPflicht();
  if (!Number.isInteger(klasseId) || klasseId <= 0 || !(await darfKlasse(ich, klasseId))) {
    throw new NutzerFehler("Diese Klasse gehört nicht zu dir.");
  }
  return ich;
}

/** Nur Texte von NutzerFehler gehen an den Browser, alles andere ins Server-Log (lib/fehler.ts) */
function fehlerText(e: unknown) {
  return sichererFehlerText(e, "unterricht");
}

const klassenSchema = z.object({
  name: z.string().trim().min(1, "Bitte gib einen Namen ein (z. B. 7B).").max(40, "Höchstens 40 Zeichen."),
  schuljahr: z.string().trim().max(20, "Schuljahr: höchstens 20 Zeichen."),
});

export async function klasseAnlegenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await lehrkraftPflicht();
  const g = klassenSchema.safeParse({ name: formular.get("name"), schuljahr: formular.get("schuljahr") ?? "" });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const k = await klasseAnlegen(ich, g.data.name, g.data.schuljahr);
  await protokollieren(
    "info",
    "klassen",
    k.bestehend ? `${ich.benutzername} ist der bestehenden Klasse ${k.name} beigetreten (wollte ${g.data.name} anlegen)` : `Klasse ${g.data.name} angelegt`,
    { id: ich.id, name: ich.benutzername },
    await klassenBezug(k.id),
  );
  revalidatePath("/unterricht");
  redirect(k.bestehend ? `/unterricht/${k.id}?schon=1` : `/unterricht/${k.id}`);
}

export async function klasseAendernAktion(klasseId: number, name: string, schuljahr: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  name = pruefeText(name, "name");
  schuljahr = pruefeText(schuljahr, "schuljahr");
  try {
    const ich = await klassePruefen(klasseId);
    const g = klassenSchema.safeParse({ name, schuljahr });
    if (!g.success) return { ok: false, text: g.error.issues[0].message };
    const da = await gleichnamigeKlasse(g.data.name, ich.demo, klasseId);
    if (da) return { ok: false, text: `Die Klasse ${da.name} gibt es schon. Jede Klasse gibt es nur einmal.` };
    await klasseAendern(klasseId, g.data.name, g.data.schuljahr);
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function klasseLoeschenAktion(klasseId: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  let admin = false;
  try {
    const ich = await klassePruefen(klasseId);
    const [k] = await db.select({ name: klasse.name, schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, klasseId));
    await klasseLoeschen(klasseId);
    await protokollieren("warnung", "klassen", `Klasse ${k?.name ?? klasseId} gelöscht`, { id: ich.id, name: ich.benutzername }, { schuleId: k?.schuleId ?? null });
    admin = ich.rolle === "admin";
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  revalidatePath("/", "layout");
  redirect(admin ? "/admin/klassen" : "/unterricht");
}

export async function codeErneuernAktion(klasseId: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  try {
    const ich = await klassePruefen(klasseId);
    await codeErneuern(klasseId);
    await protokollieren("info", "klassen", `Neuer Klassen-Code für Klasse #${klasseId}`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId));
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Neuer Code. Der alte gilt nicht mehr." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/**
 * Mehrere Schüler auf einmal anlegen: eine Zeile pro Person, „E-Mail“ oder „Benutzername E-Mail“.
 * Ist E-Mail eingerichtet, bekommt jede Person einen Link zum Passwort-Festlegen; sonst zeigen wir Startpasswörter.
 */
export async function schuelerAnlegenAktion(klasseId: number, eingabe: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  eingabe = pruefeText(eingabe, "eingabe");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await klassePruefen(klasseId);
    const warten = bremse("schuelerAnlegen", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const zeilen = [...new Set(eingabe.split(/\n+/).map((n) => n.trim()).filter(Boolean))];
    if (!zeilen.length) return { ok: false, text: "Bitte mindestens eine E-Mail-Adresse eingeben." };
    if (zeilen.length > 40) return { ok: false, text: "Höchstens 40 auf einmal." };
    const mailAn = await mailBereit();
    const [k] = await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, klasseId));
    const passwoerter: { name: string; passwort: string }[] = [];
    const perMail: string[] = [];
    const aufgenommen: string[] = [];
    const fehler: string[] = [];
    for (const z of zeilen) {
      const e = await schuelerAnlegen(klasseId, z);
      if (!e.ok) {
        fehler.push(`${z}: ${e.text}`);
        continue;
      }
      if (e.bestehend) {
        // schon vorhandener Account: nur aufnehmen und Bescheid geben
        aufgenommen.push(e.benutzername);
        await protokollieren("info", "konten", `${ich.benutzername} hat ${e.benutzername} in die Klasse ${k?.name ?? klasseId} aufgenommen`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId, e.userId));
        if (mailAn && !istPlatzhalterEmail(e.email)) {
          await mailEinreihen(
            e.email,
            mailBauen({
              betreff: `Du bist jetzt in der Klasse ${k?.name ?? ""}`,
              ueberzeile: "Klasse",
              titel: `Willkommen in der Klasse ${k?.name ?? ""}`,
              absaetze: [`Hallo ${e.benutzername},`, `${ich.benutzername} hat dich in die Klasse ${k?.name ?? ""} aufgenommen. Du siehst jetzt den Stoff, die Prüfungen und die Abgaben der Kurse dieser Klasse.`],
              fakten: [
                ["Klasse", k?.name ?? ""],
                ["Aufgenommen von", ich.benutzername],
              ],
              knopf: ["Zu Prepped", await seitenUrl("/kurse")],
            }),
            "klasse-aufgenommen",
          );
        }
        continue;
      }
      await protokollieren("info", "konten", `${ich.benutzername} hat ${e.benutzername} angelegt (Klasse ${k?.name ?? klasseId})`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId, e.userId));
      if (mailAn && (await zugangMailSchicken({ id: e.userId, email: e.email, benutzername: e.benutzername }, ich.benutzername, k?.name ?? null))) {
        perMail.push(`${e.benutzername} (${e.email})`);
      } else {
        passwoerter.push({ name: e.benutzername, passwort: e.passwort });
      }
    }
    revalidatePath(`/unterricht/${klasseId}`);
    return {
      ok: fehler.length === 0,
      text: [
        aufgenommen.length ? `${aufgenommen.length} schon vorhandene ${aufgenommen.length === 1 ? "Person" : "Personen"} aufgenommen: ${aufgenommen.join(", ")}.` : "",
        perMail.length ? `${perMail.length} angelegt, der Link zum Passwort-Festlegen ist per Mail unterwegs: ${perMail.join(", ")}.` : "",
        passwoerter.length ? `${passwoerter.length} angelegt. Startpasswörter jetzt notieren, sie werden nur einmal angezeigt:` : "",
        ...fehler,
      ]
        .filter(Boolean)
        .join("\n"),
      passwoerter,
    };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function passwortNeuAktion(klasseId: number, userId: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  userId = pruefeText(userId, "userId");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await klassePruefen(klasseId);
    // Hat der Schüler eine E-Mail-Adresse, bekommt er einen Link statt eines Passworts von der Lehrkraft
    const [u] = await db.select({ email: user.email, name: user.username }).from(user).where(eq(user.id, userId));
    if (u && !istPlatzhalterEmail(u.email) && (await mailBereit())) {
      const warten = bremse("passwortLink", ich.id);
      if (warten) return { ok: false, text: warteText(warten) };
      const pruef = await schuelerPasswortNeu(klasseId, userId);
      if (!pruef.ok) return { ok: false, text: pruef.text };
      const [k] = await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, klasseId));
      await zugangMailSchicken({ id: userId, email: u.email, benutzername: u.name ?? "" }, ich.benutzername, k?.name ?? null);
      await protokollieren("info", "konten", `${ich.benutzername} hat ${u.name} einen Link zum Passwort-Festlegen geschickt`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId, userId));
      return { ok: true, text: `Link zum Passwort-Festlegen an ${u.email} geschickt (das bisherige Passwort gilt nicht mehr).` };
    }
    const e = await schuelerPasswortNeu(klasseId, userId);
    if (!e.ok) return { ok: false, text: e.text };
    return { ok: true, text: "Neues Passwort (nur jetzt sichtbar!):", passwoerter: [{ name: "", passwort: e.passwort }] };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function mitgliedEntfernenAktion(klasseId: number, userId: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  userId = pruefeText(userId, "userId");
  try {
    const ich = await klassePruefen(klasseId);
    if (userId === ich.id) return { ok: false, text: "Dich selbst kannst du nicht entfernen." };
    const [u] = await db.select({ name: user.username }).from(user).where(eq(user.id, userId));
    await mitgliedEntfernen(klasseId, userId);
    await protokollieren("info", "klassen", `${u?.name ?? userId} aus Klasse #${klasseId} entfernt`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId, userId));
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: "Aus der Klasse entfernt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function lehrkraftHinzufuegenAktion(klasseId: number, benutzername: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  benutzername = pruefeText(benutzername, "benutzername");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await klassePruefen(klasseId);
    const e = await lehrkraftHinzufuegen(klasseId, benutzername);
    if (e.ok) await protokollieren("info", "klassen", `${benutzername} als Lehrkraft zu Klasse #${klasseId} dazugenommen`, { id: ich.id, name: ich.benutzername }, await klassenBezug(klasseId));
    revalidatePath(`/unterricht/${klasseId}`);
    return e;
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

const blattSchema = z.object({
  titel: z.string().trim().min(1, "Bitte gib einen Titel ein.").max(100, "Titel: höchstens 100 Zeichen."),
  eingabe: z.string().trim().min(1, "Bitte gib die Beispiele ein.").max(2000, "Höchstens 2000 Zeichen."),
  frist: z.string().trim().optional(),
  nachFrist: z.enum(["verspaetet", "sperren"]),
  schwelle: z.coerce.number().int().min(1, "Schwelle: 1 bis 100 %.").max(100, "Schwelle: 1 bis 100 %."),
});

/** Bonus-Stufen aus dem Formular (bonusBelohnung/bonusEingabe, je Zeile ein Paar) */
function bonusAusFormular(f: FormData) {
  const belohnungen = f.getAll("bonusBelohnung").map((x) => String(x).slice(0, 100));
  const eingaben = f.getAll("bonusEingabe").map((x) => String(x).slice(0, 2000));
  return eingaben.slice(0, 10).map((eingabe, i) => ({ belohnung: belohnungen[i] ?? "", eingabe }));
}

/** Blatt prüfen: gibt es es, und darf diese Lehrkraft es verwalten? */
async function blattPruefen(blattId: number) {
  const ich = await lehrkraftPflicht();
  const blatt = Number.isInteger(blattId) && blattId > 0 ? await blattLesen(blattId) : null;
  if (!blatt || !(await darfBlatt(ich, blatt))) throw new NutzerFehler("Dieses Blatt gibt es nicht.");
  return { ich, blatt };
}

/** Blatt anlegen (für einen Kurs oder eine Klasse; ohne blattId) oder ändern. */
export async function blattSpeichernAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const kursId = Number(formular.get("kursId") || 0);
  const klasseId = Number(formular.get("klasseId") || 0);
  const blattId = Number(formular.get("blattId") || 0);
  const g = blattSchema.safeParse({
    titel: formular.get("titel"),
    eingabe: formular.get("eingabe"),
    frist: formular.get("frist") ?? "",
    nachFrist: formular.get("nachFrist"),
    schwelle: formular.get("schwelle"),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const frist = g.data.frist ? wienZuDate(g.data.frist) : null;
  if (g.data.frist && !frist) return { ok: false, text: "Die Frist ist kein gültiges Datum." };
  const daten: BlattDaten = {
    titel: g.data.titel,
    eingabe: g.data.eingabe,
    frist,
    nachFrist: g.data.nachFrist,
    schwelle: g.data.schwelle,
    dateiAbgabe: formular.get("dateiAbgabe") === "ja",
    bonus: bonusAusFormular(formular),
  };

  if (blattId) {
    try {
      const { ich, blatt } = await blattPruefen(blattId);
      const e = await blattAendern(blatt.id, daten);
      await protokollieren("info", "klassen", `Aufgabenblatt „${daten.titel}“ geändert`, { id: ich.id, name: ich.benutzername });
      revalidatePath(`/unterricht/blatt/${blatt.id}`);
      return e;
    } catch (e) {
      return { ok: false, text: fehlerText(e) };
    }
  }
  const ich = await lehrkraftPflicht();
  let ziel: { kursId: number } | { klasseId: number };
  if (kursId) {
    if (!(await darfKurs(ich, kursId))) return { ok: false, text: "Dieser Kurs gehört nicht zu dir." };
    ziel = { kursId };
  } else {
    if (!(await darfKlasse(ich, klasseId))) return { ok: false, text: "Diese Klasse gehört nicht zu dir." };
    ziel = { klasseId };
  }
  const e = await blattAnlegen(ziel, ich.id, daten);
  if (!e.ok) return { ok: false, text: e.text };
  await protokollieren("info", "klassen", `Aufgabenblatt „${daten.titel}“ angelegt`, { id: ich.id, name: ich.benutzername });
  revalidatePath(kursId ? `/unterricht/kurs/${kursId}` : `/unterricht/${klasseId}`);
  redirect(`/unterricht/blatt/${e.id}`);
}

export async function blattLoeschenAktion(blattId: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  blattId = pruefeZahl(blattId, "blattId");
  let zurueck = "/unterricht";
  try {
    const { ich, blatt } = await blattPruefen(blattId);
    await blattLoeschen(blattId);
    await protokollieren("warnung", "klassen", `Aufgabenblatt „${blatt.titel}“ gelöscht`, { id: ich.id, name: ich.benutzername });
    zurueck = blatt.kursId ? `/unterricht/kurs/${blatt.kursId}` : `/unterricht/${blatt.klasseId}`;
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  revalidatePath(zurueck);
  redirect(zurueck);
}

export async function frageBeantwortetAktion(blattId: number, userId: string, beispiel: string, wert: boolean): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  blattId = pruefeZahl(blattId, "blattId");
  userId = pruefeText(userId, "userId");
  beispiel = pruefeText(beispiel, "beispiel");
  wert = pruefeWahr(wert, "wert");
  try {
    await blattPruefen(blattId);
    await frageBeantwortetSetzen(blattId, userId, beispiel, wert);
    revalidatePath(`/unterricht/blatt/${blattId}`);
    return { ok: true, text: wert ? "Als beantwortet markiert." : "Wieder offen." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function schuljahrWechselnAktion(klasseId: number, name: string, schuljahr: string, archivieren: boolean): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  name = pruefeText(name, "name");
  schuljahr = pruefeText(schuljahr, "schuljahr");
  archivieren = pruefeWahr(archivieren, "archivieren");
  try {
    const ich = await klassePruefen(klasseId);
    const g = klassenSchema.safeParse({ name, schuljahr });
    if (!g.success) return { ok: false, text: g.error.issues[0].message };
    const [alt] = await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, klasseId));
    const da = await gleichnamigeKlasse(g.data.name, ich.demo, klasseId);
    if (da) {
      return {
        ok: false,
        text: `Die Klasse ${da.name} gibt es noch. Zuerst dort das neue Schuljahr starten (dann heißt sie z. B. eine Stufe höher), danach hier.`,
      };
    }
    await schuljahrWechseln(klasseId, g.data.name, g.data.schuljahr, archivieren);
    await protokollieren("info", "klassen", `Schuljahreswechsel: ${alt?.name ?? klasseId} → ${g.data.name} (${g.data.schuljahr || "ohne Schuljahr"})${archivieren ? ", Aufgabenblätter archiviert" : ""}`, {
      id: ich.id,
      name: ich.benutzername,
    }, await klassenBezug(klasseId));
    revalidatePath(`/unterricht/${klasseId}`);
    return { ok: true, text: `Erledigt: Die Klasse heißt jetzt ${g.data.name}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/* ---------- Nutzer suchen (statt Namen eintippen) ---------- */

/** Für das Suchfeld beim Hinzufügen. Lehrkräfte sehen E-Mail-Adressen nur gekürzt. */
export async function nutzerSuchenAktion(suche: string, art: "schueler" | "lehrkraft", ohne: string[] = []): Promise<NutzerTreffer[]> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  suche = pruefeText(suche, "suche");
  art = pruefeAuswahl(art, ["schueler", "lehrkraft"] as const, "art");
  ohne = ohne === undefined ? [] : pruefeTexte(ohne, "ohne");
  const ich = await lehrkraftPflicht();
  if (ich.demo) return [];
  // Lehrkräfte: keine E-Mail-Adressen in der Antwort und keine Teil-Suche darin (lib/nutzer-suche.ts)
  return nutzerSuchen(suche, art, ohne.slice(0, 500), { mitEmail: ich.rolle === "admin" });
}

/** Neuen Schüler-Account anlegen: Vorname, Nachname, E-Mail */
export async function schuelerNeuAktion(klasseId: number, d: { vorname: string; nachname: string; email: string }): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  const g = z
    .object({
      vorname: z.string().trim().max(60, "Vorname: höchstens 60 Zeichen."),
      nachname: z.string().trim().max(60, "Nachname: höchstens 60 Zeichen."),
      email: z.string().trim().max(200).email("Bitte eine gültige E-Mail-Adresse eingeben.").or(z.literal("")),
    })
    .safeParse(d);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const vorname = g.data.vorname.replace(/\s+/g, "-");
  const { nachname, email } = g.data;
  if (!vorname || !nachname || !email) return { ok: false, text: "Bitte Vorname, Nachname und E-Mail ausfüllen." };
  return schuelerAnlegenAktion(klasseId, `${vorname} ${nachname} ${email}`);
}

/* ---------- Schüler einladen (Link, Code und QR direkt bei Klasse und Kurs) ---------- */

/** Darf diese Lehrkraft in die Klasse einladen? Eigene Klasse oder Klasse eines eigenen Kurses. */
async function darfKlasseEinladen(ich: AktuellerNutzer, klasseId: number) {
  if (await darfKlasse(ich, klasseId)) return true;
  return (await kurseDerLehrkraft(ich)).some((k) => k.klassen.some((x) => x.id === klasseId));
}

export type KlassenEinladungErgebnis = Ergebnis & { link?: string; code?: string; qr?: string };

export async function klassenEinladungErstellen(klasseId: number, tage: number, maxNutzungen: number): Promise<KlassenEinladungErgebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  tage = pruefeZahl(tage, "tage");
  maxNutzungen = pruefeZahl(maxNutzungen, "maxNutzungen");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  if (!Number.isInteger(klasseId) || !(await darfKlasseEinladen(ich, klasseId))) return { ok: false, text: "Diese Klasse gehört nicht zu dir." };
  const t = [7, 14, 30, 90].includes(tage) ? tage : 30;
  const n = [0, 1, 30, 40].includes(maxNutzungen) ? maxNutzungen : 0;
  const [k] = await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, klasseId));
  const e = await einladungMitMail(ich, { rolle: "mitglied", klasseId, klasseName: k?.name ?? null, email: "", notiz: `Link für ${k?.name ?? "Klasse"}`, maxNutzungen: n, tage: t });
  if (!e.ok || !e.link) return { ok: false, text: e.text };
  revalidatePath(`/unterricht/${klasseId}`);
  revalidatePath("/unterricht/einladungen");
  return { ok: true, text: `Link für ${k?.name ?? "die Klasse"} erstellt – gültig ${t} Tage${n ? `, für ${n} Personen` : ""}.`, link: e.link, code: e.code, qr: await qrSvg(e.link) };
}

/** Link einer Klasse zurückziehen (auch Links von Kolleg:innen derselben Klasse) */
export async function klassenEinladungZurueckziehen(id: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const [e] = await db.select({ klasseId: einladung.klasseId, von: einladung.erstelltVon }).from(einladung).where(eq(einladung.id, id));
  if (!e || (e.von !== ich.id && !(e.klasseId && (await darfKlasseEinladen(ich, e.klasseId))))) return { ok: false, text: "Diesen Link gibt es nicht." };
  await einladungWiderrufen(id);
  await protokollieren("info", "einladungen", `${ich.benutzername} hat Einladung #${id} zurückgezogen`, { id: ich.id, name: ich.benutzername }, await klassenBezug(e.klasseId));
  if (e.klasseId) revalidatePath(`/unterricht/${e.klasseId}`);
  revalidatePath("/unterricht/einladungen");
  return { ok: true, text: "Zurückgezogen – der Link geht nicht mehr." };
}
