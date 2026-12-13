"use server";
import { zugangLesen } from "@/lib/zugang";
import { demoGesperrt } from "@/lib/session";
/**
 * Server-Funktionen für Kurse (Fach × Klasse(n) × Lehrkraft). Jede prüft lehrkraftPflicht() und darfKurs().
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { einladung, klasse, pruefung } from "@/lib/db/schema";
import { einladungMitMail } from "@/lib/einladung-verschicken";
import { fachNamen } from "@/lib/inhalte";
import { darfKlasse } from "@/lib/klassen";
import {
  darfKurs,
  darfThemaZuweisen,
  klassenErlaubt,
  kursAendern,
  kursAnlegen,
  kursLehrkraftDazu,
  kursLehrkraftEntfernen,
  kursLesen,
  kursLoeschen,
  kurseDerLehrkraft,
  themaInfosLesen,
  themaZuweisen,
} from "@/lib/kurse";
import { mitteilungAnlegen, mitteilungLesen, mitteilungLoeschen } from "@/lib/mitteilungen";
import { ARTEN, pruefungKlassenSetzen } from "@/lib/pruefungen";
import { kursBezug, protokollieren } from "@/lib/protokoll";
import { lehrkraftPflicht } from "@/lib/session";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { pruefeFormular, pruefeText, pruefeWahr, pruefeZahl, pruefeZahlOderNull, pruefeZahlen } from "@/lib/eingaben";
import { fehlerText as sichererFehlerText, NutzerFehler } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";

export type Ergebnis = { ok: boolean; text: string; link?: string; code?: string };

/** Nur Texte von NutzerFehler gehen an den Browser, alles andere ins Server-Log (lib/fehler.ts) */
const fehlerText = (e: unknown) => sichererFehlerText(e, "kurse");
const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

async function kursPruefen(kursId: number) {
  const ich = await lehrkraftPflicht();
  if (!Number.isInteger(kursId) || kursId <= 0 || !(await darfKurs(ich, kursId))) throw new NutzerFehler("Dieser Kurs gehört nicht zu dir.");
  return ich;
}

const kursSchema = z.object({
  fach: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{0,40}$/, "Bitte ein Fach wählen."),
  name: z.string().trim().max(60, "Name: höchstens 60 Zeichen."),
  klassenIds: z.array(z.coerce.number().int().positive()).max(10),
});

export async function kursAnlegenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await lehrkraftPflicht();
  const g = kursSchema.safeParse({ fach: formular.get("fach"), name: formular.get("name") ?? "", klassenIds: formular.getAll("klassen") });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  if (!g.data.klassenIds.length) return { ok: false, text: "Bitte mindestens eine Klasse wählen." };
  if (!(await klassenErlaubt(ich, g.data.klassenIds))) return { ok: false, text: "Diese Klasse gibt es nicht." };
  const lehrkraftId = ich.rolle === "admin" ? String(formular.get("lehrkraft") || "") || null : null;
  const id = await kursAnlegen(ich, { ...g.data, lehrkraftId });
  const k = await kursLesen(id, await fachNamen());
  await protokollieren("info", "klassen", `Kurs ${k?.anzeige ?? id} angelegt`, wer(ich), await kursBezug(id));
  revalidatePath("/unterricht");
  redirect(`/unterricht/kurs/${id}`);
}

export async function kursAendernAktion(kursId: number, name: string, klassenIds: number[]): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  name = pruefeText(name, "name");
  klassenIds = pruefeZahlen(klassenIds, "klassenIds");
  try {
    const ich = await kursPruefen(kursId);
    const g = kursSchema.pick({ name: true, klassenIds: true }).safeParse({ name, klassenIds });
    if (!g.success) return { ok: false, text: g.error.issues[0].message };
    if (!g.data.klassenIds.length) return { ok: false, text: "Ein Kurs braucht mindestens eine Klasse." };
    if (!(await klassenErlaubt(ich, g.data.klassenIds, kursId))) return { ok: false, text: "Diese Klasse gibt es nicht." };
    await kursAendern(kursId, g.data);
    await protokollieren("info", "klassen", `Kurs #${kursId} geändert`, wer(ich), await kursBezug(kursId));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    return { ok: true, text: "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function kursLoeschenAktion(kursId: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  let admin = false;
  try {
    const ich = await kursPruefen(kursId);
    const k = await kursLesen(kursId, await fachNamen());
    const bezug = await kursBezug(kursId);
    await kursLoeschen(kursId);
    await protokollieren("warnung", "klassen", `Kurs ${k?.anzeige ?? kursId} gelöscht (mit seinen Aufgabenblättern und Prüfungen)`, wer(ich), bezug);
    admin = ich.rolle === "admin";
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  revalidatePath("/", "layout");
  redirect(admin ? "/admin/kurse" : "/unterricht");
}

export async function kursLehrkraftDazuAktion(kursId: number, benutzername: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  benutzername = pruefeText(benutzername, "benutzername");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await kursPruefen(kursId);
    const e = await kursLehrkraftDazu(kursId, benutzername);
    if (e.ok) await protokollieren("info", "klassen", `${benutzername} unterrichtet jetzt auch Kurs #${kursId}`, wer(ich), await kursBezug(kursId));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    return e;
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function kursLehrkraftEntfernenAktion(kursId: number, userId: string): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  userId = pruefeText(userId, "userId");
  try {
    const ich = await kursPruefen(kursId);
    const k = await kursLesen(kursId);
    if (k && k.lehrkraefte.length <= 1) return { ok: false, text: "Ein Kurs braucht mindestens eine Lehrkraft." };
    await kursLehrkraftEntfernen(kursId, userId);
    await protokollieren("info", "klassen", `Lehrkraft aus Kurs #${kursId} genommen`, wer(ich), await kursBezug(kursId, userId));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    return { ok: true, text: "Entfernt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Stoff (Thema "fach/thema") dem Kurs zuweisen oder wegnehmen. */
export async function stoffZuweisenAktion(kursId: number, themaId: string, an: boolean): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  themaId = pruefeText(themaId, "themaId");
  an = pruefeWahr(an, "an");
  try {
    const ich = await kursPruefen(kursId);
    if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(themaId)) return { ok: false, text: "Unbekannter Stoff." };
    const info = (await themaInfosLesen()).get(themaId);
    if (!darfThemaZuweisen(ich, info)) return { ok: false, text: "Diesen Stoff kannst du nicht zuweisen (er gehört einer anderen Lehrkraft)." };
    // Demo: nur allgemeiner Stoff (nichts, was Lehrkräfte selbst angelegt haben)
    if (ich.demo && !(await zugangLesen(ich)).themaErlaubt(themaId)) return { ok: false, text: "In der Demo geht nur der allgemeine Stoff." };
    await themaZuweisen(kursId, themaId, an);
    await protokollieren("info", "stoff", `${themaId} ${an ? "→" : "weg von"} Kurs #${kursId}`, wer(ich), await kursBezug(kursId));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    revalidatePath("/", "layout");
    return { ok: true, text: an ? "Zugewiesen." : "Weggenommen." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Ein Thema einer (kommenden) Prüfung des Kurses zuordnen – oder keiner. Die Schüler sehen dann „für 1. Schularbeit“. */
export async function stoffPruefungAktion(kursId: number, themaId: string, pruefungId: number | null): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  themaId = pruefeText(themaId, "themaId");
  pruefungId = pruefeZahlOderNull(pruefungId, "pruefungId");
  try {
    const ich = await kursPruefen(kursId);
    const [fach, slug] = themaId.split("/");
    const k = await kursLesen(kursId);
    if (!k || k.fach !== fach || !slug) return { ok: false, text: "Nur Stoff aus dem Fach des Kurses." };
    const heute = new Date().toISOString().slice(0, 10);
    const liste = (await db.select().from(pruefung).where(eq(pruefung.kursId, kursId))).filter((p) => p.datum >= heute);
    if (pruefungId && !liste.some((p) => p.id === pruefungId)) return { ok: false, text: "Diese Prüfung gibt es nicht (mehr)." };
    if (pruefungId) await themaZuweisen(kursId, themaId, true);
    for (const p of liste) {
      const hat = p.themen.includes(slug);
      const soll = p.id === pruefungId;
      if (hat !== soll) await db.update(pruefung).set({ themen: soll ? [...p.themen, slug] : p.themen.filter((t) => t !== slug) }).where(eq(pruefung.id, p.id));
    }
    await protokollieren("info", "stoff", `${themaId} in Kurs ${k.anzeige}: ${pruefungId ? `für Prüfung #${pruefungId}` : "keine Prüfung"}`, wer(ich));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    revalidatePath("/", "layout");
    return { ok: true, text: "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** „Wie Mathe 8b“: die Zuweisungen im Fach aus einem anderen eigenen Kurs übernehmen. */
export async function stoffUebernehmenAktion(kursId: number, vonKursId: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  vonKursId = pruefeZahl(vonKursId, "vonKursId");
  try {
    const ich = await kursPruefen(kursId);
    await kursPruefen(vonKursId);
    const [ziel, quelle] = await Promise.all([kursLesen(kursId), kursLesen(vonKursId)]);
    if (!ziel || !quelle || ziel.fach !== quelle.fach) return { ok: false, text: "Nur Kurse im gleichen Fach." };
    const imFach = (t: string) => t.startsWith(`${ziel.fach}/`);
    const soll = new Set(quelle.themen.filter(imFach));
    const infos = await themaInfosLesen();
    let geaendert = 0;
    for (const t of soll) {
      if (!ziel.themen.includes(t) && darfThemaZuweisen(ich, infos.get(t))) {
        await themaZuweisen(kursId, t, true);
        geaendert++;
      }
    }
    for (const t of ziel.themen.filter(imFach)) {
      if (!soll.has(t)) {
        await themaZuweisen(kursId, t, false);
        geaendert++;
      }
    }
    await protokollieren("info", "stoff", `Kurs ${ziel.anzeige}: Stoff wie ${quelle.anzeige} (${geaendert} Änderungen)`, wer(ich));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    revalidatePath("/", "layout");
    return { ok: true, text: geaendert ? `Übernommen (${geaendert} ${geaendert === 1 ? "Änderung" : "Änderungen"}).` : "War schon gleich." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

const pruefungKursSchema = z.object({
  art: z.enum(ARTEN),
  titel: z.string().trim().min(1, "Bitte einen Titel eingeben.").max(80, "Titel: höchstens 80 Zeichen."),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte ein gültiges Datum wählen."),
  themen: z.array(z.string()).default([]),
  notiz: z.string().trim().max(500, "Notiz: höchstens 500 Zeichen.").default(""),
});

/** Prüfung im Kurs anlegen oder ändern (id im Formular). Sehen nur die Schüler dieses Kurses. */
export async function kursPruefungSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const kursId = Number(formular.get("kursId"));
  let ich;
  try {
    ich = await kursPruefen(kursId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  const g = pruefungKursSchema.safeParse({
    art: formular.get("art"),
    titel: formular.get("titel"),
    datum: formular.get("datum"),
    themen: formular.getAll("themen").map(String),
    notiz: formular.get("notiz") ?? "",
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const k = await kursLesen(kursId);
  if (!k) return { ok: false, text: "Diesen Kurs gibt es nicht." };
  // nur Themen des Kurses aus seinem Fach (gespeichert als Ordnername)
  const erlaubt = new Set(k.themen.filter((t) => t.startsWith(`${k.fach}/`)).map((t) => t.split("/")[1]));
  const themen = [...new Set(g.data.themen)].filter((t) => erlaubt.has(t));
  // Nur für bestimmte Klassen des Kurses? (leer = ganzer Kurs) – nur Klassen, die wirklich zum Kurs gehören
  const kursKlassen = new Map(k.klassen.map((x) => [x.id, x.name]));
  const klassenIds = [...new Set(formular.getAll("klassen").map((x) => Number(x)))];
  if (klassenIds.some((x) => !kursKlassen.has(x))) return { ok: false, text: "Diese Klasse gehört nicht zum Kurs." };
  // alle Klassen des Kurses angehakt = ganzer Kurs
  const nurKlassen = klassenIds.length === kursKlassen.size ? [] : klassenIds;
  const werte = { fach: k.fach, art: g.data.art, titel: g.data.titel, datum: g.data.datum, notiz: g.data.notiz, themen, kursId, erstelltVon: ich.id };
  const id = Number(formular.get("id") || 0);
  let gespeichert = id;
  if (id) {
    const r = await db
      .update(pruefung)
      .set(werte)
      .where(and(eq(pruefung.id, id), eq(pruefung.kursId, kursId)))
      .returning({ id: pruefung.id });
    if (!r.length) return { ok: false, text: "Diese Prüfung gibt es nicht." };
  } else {
    [{ id: gespeichert }] = await db.insert(pruefung).values(werte).returning({ id: pruefung.id });
  }
  await pruefungKlassenSetzen(gespeichert, nurKlassen);
  const fuer = nurKlassen.length ? ` (nur ${nurKlassen.map((x) => kursKlassen.get(x)).join(", ")})` : "";
  await protokollieren("info", "klassen", `Prüfung „${werte.titel}“ (${werte.datum}) für Kurs ${k.anzeige}${fuer} gespeichert`, wer(ich));
  revalidatePath(`/unterricht/kurs/${kursId}`);
  revalidatePath("/", "layout");
  return { ok: true, text: `Gespeichert: ${werte.titel} am ${werte.datum}${fuer}.` };
}

export async function kursPruefungLoeschen(kursId: number, id: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  kursId = pruefeZahl(kursId, "kursId");
  id = pruefeZahl(id, "id");
  try {
    const ich = await kursPruefen(kursId);
    const r = await db
      .delete(pruefung)
      .where(and(eq(pruefung.id, id), eq(pruefung.kursId, kursId)))
      .returning({ titel: pruefung.titel });
    if (!r.length) return { ok: false, text: "Diese Prüfung gibt es nicht." };
    await protokollieren("info", "klassen", `Prüfung „${r[0].titel}“ gelöscht`, wer(ich));
    revalidatePath(`/unterricht/kurs/${kursId}`);
    revalidatePath("/", "layout");
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/* ------------------- Einladungen durch Lehrkräfte ------------------- */

const einladungSchema = z.object({
  rolle: z.enum(["lehrkraft", "mitglied"]),
  klasseId: z.coerce.number().int().min(0),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Die E-Mail-Adresse stimmt nicht.").max(200)]),
  notiz: z.string().trim().max(120, "Notiz: höchstens 120 Zeichen."),
  maxNutzungen: z.coerce.number().int().min(0).max(500),
  tage: z.coerce.number().int().min(1).max(90),
  code: z.string().trim().max(30, "Code: höchstens 24 Zeichen."),
});

/**
 * Lehrkräfte laden Schüler in ihre Klassen ein (wie der Admin, nur für eigene Klassen). Lehrkraft-Einladungen
 * (Rolle Lehrkraft) erstellt nur der Admin – auch wenn er diese Seite benutzt; alles steht im Protokoll.
 */
export async function einladungLehrkraft(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const g = einladungSchema.safeParse({
    rolle: formular.get("rolle"),
    klasseId: formular.get("klasseId") || 0,
    email: formular.get("email") ?? "",
    notiz: formular.get("notiz") ?? "",
    maxNutzungen: formular.get("maxNutzungen"),
    tage: formular.get("tage"),
    code: formular.get("code") ?? "",
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const d = g.data;
  // Die Rolle Lehrkraft vergibt nur der Admin (Audit K3/SEC-02): sonst könnte jede Lehrkraft beliebig viele weitere
  // Lehrkräfte schaffen – auch aus bestehenden Schülerkonten.
  if (d.rolle === "lehrkraft" && ich.rolle !== "admin") return { ok: false, text: "Lehrkräfte lädt nur der Admin ein. Schreib ihm, wen du dazuholen möchtest." };
  if (d.klasseId) {
    // eigene Klasse oder Klasse eines eigenen Kurses
    const meineKlassen = new Set((await kurseDerLehrkraft(ich)).flatMap((k) => k.klassen.map((x) => x.id)));
    if (!meineKlassen.has(d.klasseId) && !(await darfKlasse(ich, d.klasseId))) return { ok: false, text: "Diese Klasse gehört nicht zu dir." };
  } else if (d.rolle === "mitglied") {
    return { ok: false, text: "Bitte wähle die Klasse, in die du Schüler einlädst." };
  }
  const [k] = d.klasseId ? await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, d.klasseId)) : [];
  const e = await einladungMitMail(ich, { ...d, klasseId: d.klasseId || null, klasseName: k?.name ?? null });
  revalidatePath("/unterricht/einladungen");
  return e;
}

export async function einladungWiderrufenLehrkraft(id: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await lehrkraftPflicht();
  const r = await db
    .update(einladung)
    .set({ widerrufen: true })
    .where(and(eq(einladung.id, id), eq(einladung.erstelltVon, ich.id)))
    .returning({ id: einladung.id });
  if (!r.length) return { ok: false, text: "Diese Einladung gibt es nicht." };
  await protokollieren("info", "einladungen", `${ich.benutzername} hat Einladung #${id} widerrufen`, wer(ich));
  revalidatePath("/unterricht/einladungen");
  return { ok: true, text: "Widerrufen." };
}

/* ---------- Mitteilungen an den Kurs ---------- */

export async function mitteilungSchicken(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const kursId = Number(f.get("kursId"));
  let ich;
  try {
    ich = await kursPruefen(kursId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  const text = String(f.get("text") ?? "").trim();
  if (text.length < 3 || text.length > 1000) return { ok: false, text: "Bitte 3 bis 1000 Zeichen schreiben." };
  const perMail = f.get("perMail") === "ja";
  if (perMail) {
    const warten = bremse("mitteilungMail", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
  }
  const r = await mitteilungAnlegen(kursId, ich, text, perMail);
  await protokollieren("info", "klassen", `Mitteilung an Kurs #${kursId}${perMail ? ` (per Mail an ${r.mails})` : ""}: „${text.slice(0, 80)}“`, wer(ich), await kursBezug(kursId));
  revalidatePath(`/unterricht/kurs/${kursId}`);
  revalidatePath("/");
  revalidatePath("/kurse");
  return { ok: true, text: perMail ? `Verschickt – auch per Mail an ${r.mails} ${r.mails === 1 ? "Person" : "Personen"}.` : "Verschickt." };
}

export async function mitteilungEntfernen(id: number): Promise<Ergebnis> {
  await funktionPflicht("unterricht");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const m = await mitteilungLesen(id);
  if (!m) return { ok: false, text: "Gibt es nicht mehr." };
  try {
    await kursPruefen(m.kursId);
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
  await mitteilungLoeschen(id);
  revalidatePath(`/unterricht/kurs/${m.kursId}`);
  revalidatePath("/");
  revalidatePath("/kurse");
  return { ok: true, text: "Gelöscht." };
}
