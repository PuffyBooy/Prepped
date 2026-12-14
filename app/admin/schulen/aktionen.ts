"use server";
/**
 * Server-Funktionen für Admin → Schulen. JEDE Funktion prüft zuerst mit adminPflicht(), dass wirklich der Admin sie aufruft.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { anfrageStatusSetzen } from "@/lib/anfragen";
import { einladungMitMail } from "@/lib/einladung-verschicken";
import { pruefeFormular, pruefeZahl } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { SCHUL_STATUS, schuleZuId, schwelleSetzen } from "@/lib/schulen";
import { personFinden, schulAdminSetzen, schuleNeuAnlegen, schuleSpeichern } from "@/lib/schulen-admin";
import { schulKiBudgetSetzen } from "@/lib/plaene-admin";
import { adminPflicht } from "@/lib/session";
import { grosseAktionFehlt } from "@/lib/grosse-aktion";
import { Client } from "pg";
import { QUELLE_NAME, quelleHolen, standAusEbene, verzeichnisImportieren } from "@/lib/schulverzeichnis";
import { adressenImportieren, bevZipHolen, zipWeg } from "@/lib/schul-adressen";
import { offeneRegistrierungSetzen } from "@/lib/schulwahl";

export type SchulErgebnis = { ok: boolean; text: string; link?: string; code?: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

export async function schwelleSpeichern(_v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const n = Number.parseInt(String(formular.get("schwelle") ?? ""), 10);
  if (!Number.isFinite(n) || n < 1 || n > 100000) return { ok: false, text: "Bitte eine Zahl ab 1 eingeben." };
  await schwelleSetzen(n);
  await protokollieren("info", "einstellungen", `Schwelle für Schulen auf ${n} aktive Schüler gesetzt`, wer(ich));
  revalidatePath("/admin/schulen");
  revalidatePath("/admin");
  return { ok: true, text: `Gespeichert: Hinweis ab ${n} aktiven Schülern.` };
}

const grunddaten = {
  name: z.string().trim().min(2, "Bitte den Namen der Schule angeben.").max(200),
  ort: z.string().trim().max(120),
  plz: z.string().trim().regex(/^(\d{4})?$/, "Die PLZ hat in Österreich 4 Ziffern."),
  strasse: z.string().trim().max(160),
  bundesland: z.string().trim().max(40),
  schultyp: z.string().trim().max(40),
};
const neuSchema = z.object({ ...grunddaten, anfrage: z.coerce.number().int().min(0).default(0) });
const bearbeitenSchema = z.object({
  ...grunddaten,
  status: z.enum(SCHUL_STATUS),
  offiziell: z.boolean(),
  subdomain: z.string().max(80),
  mailDomains: z.string().max(1000),
});

const text = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function schuleBearbeiten(schuleId: number, _v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  schuleId = pruefeZahl(schuleId, "id");
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const vorher = await schuleZuId(schuleId);
  if (!vorher) return { ok: false, text: "Diese Schule gibt es nicht." };
  const g = bearbeitenSchema.safeParse({
    name: text(formular, "name"),
    ort: text(formular, "ort"),
    plz: text(formular, "plz"),
    strasse: text(formular, "strasse"),
    bundesland: text(formular, "bundesland"),
    schultyp: text(formular, "schultyp"),
    status: text(formular, "status"),
    offiziell: formular.get("offiziell") === "on",
    subdomain: text(formular, "subdomain"),
    mailDomains: text(formular, "mailDomains"),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const r = await schuleSpeichern(schuleId, g.data);
  if (!r.ok) return { ok: false, text: r.fehler };
  // Was sich geändert hat, kurz dazuschreiben (Status, offiziell, Name) – damit man im Protokoll sieht, wer was freigegeben hat
  const teile: string[] = [];
  if (vorher.name !== g.data.name) teile.push(`Name „${vorher.name}“ → „${g.data.name}“`);
  if (vorher.status !== g.data.status) teile.push(`Status ${vorher.status} → ${g.data.status}`);
  if (Boolean(vorher.offiziell) !== g.data.offiziell) teile.push(g.data.offiziell ? "jetzt offiziell" : "nicht mehr offiziell");
  await protokollieren("info", "schulen", `Schule #${schuleId} (${g.data.name}) bearbeitet${teile.length ? `: ${teile.join(", ")}` : ""}`, wer(ich), { schuleId });
  revalidatePath("/admin/schulen", "layout");
  return { ok: true, text: "Gespeichert." };
}

export async function schuleAnlegen(_v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = neuSchema.safeParse({
    name: text(formular, "name"),
    ort: text(formular, "ort"),
    plz: text(formular, "plz"),
    strasse: text(formular, "strasse"),
    bundesland: text(formular, "bundesland"),
    schultyp: text(formular, "schultyp"),
    anfrage: formular.get("anfrage") || 0,
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const id = await schuleNeuAnlegen(g.data);
  if (g.data.anfrage) {
    await anfrageStatusSetzen(g.data.anfrage, "in Kontakt");
    revalidatePath("/admin/anfragen");
  }
  await protokollieren("info", "einstellungen", `Schule #${id} (${g.data.name}) angelegt`, wer(ich), { schuleId: id });
  revalidatePath("/admin/schulen");
  redirect(`/admin/schulen/${id}?neu=1`);
}

/** Schulanfrage → bestehende Schule übernehmen: Anfrage „in Kontakt“, weiter zur Schule */
export async function anfrageSchuleUebernehmen(anfrageId: number, schuleId: number): Promise<void> {
  anfrageId = pruefeZahl(anfrageId, "anfrage");
  schuleId = pruefeZahl(schuleId, "schule");
  const ich = await adminPflicht();
  const s = await schuleZuId(schuleId);
  if (!s) return;
  await anfrageStatusSetzen(anfrageId, "in Kontakt");
  await protokollieren("info", "schulen", `Schulanfrage #${anfrageId} der Schule ${s.name} (#${schuleId}) zugeordnet`, wer(ich), { schuleId });
  revalidatePath("/admin/anfragen");
  redirect(`/admin/schulen/${schuleId}`);
}

/**
 * Schul-Admin einladen: Gibt es die Person schon (Benutzername, #Nummer oder E-Mail), wird sie sofort Schul-Admin
 * der Schule. Sonst gibt es einen Einladungslink als Lehrkraft (bei E-Mail auch per Mail) – nach der Registrierung
 * hier nochmal eintragen. (Einladungen können keine Schule tragen; so bleibt lib/einladungen.ts unverändert.)
 */
export async function schulAdminEinladen(schuleId: number, _v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  schuleId = pruefeZahl(schuleId, "id");
  pruefeFormular(formular);
  // Schul-Admin machen / als Lehrkraft einladen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const s = await schuleZuId(schuleId);
  if (!s) return { ok: false, text: "Diese Schule gibt es nicht." };
  const eingabe = text(formular, "person").trim().slice(0, 200);
  if (eingabe.length < 2) return { ok: false, text: "Bitte Benutzername, Nummer oder E-Mail angeben." };
  const p = await personFinden(eingabe);
  if (p) {
    const r = await schulAdminSetzen(schuleId, p.id);
    if (!r.ok) return { ok: false, text: r.fehler };
    await protokollieren("info", "konten", `${p.benutzername ?? "#" + p.nummer} ist jetzt Schul-Admin von ${s.name}`, wer(ich), { schuleId, zielId: p.id });
    revalidatePath(`/admin/schulen/${schuleId}`);
    return { ok: true, text: `${p.benutzername ?? "#" + p.nummer} ist jetzt Schul-Admin von ${s.name}.` };
  }
  const email = eingabe.includes("@") ? eingabe : "";
  if (email && !z.string().email().safeParse(email).success) return { ok: false, text: "Die E-Mail-Adresse stimmt nicht." };
  if (!email) return { ok: false, text: `Niemand mit „${eingabe}“ gefunden. Für neue Personen bitte die E-Mail-Adresse angeben.` };
  const e = await einladungMitMail(ich, {
    rolle: "lehrkraft",
    klasseId: null,
    klasseName: null,
    email,
    notiz: `Schul-Admin ${s.name}`.slice(0, 120),
    maxNutzungen: 1,
    tage: 14,
  });
  return {
    ...e,
    text: `${e.text} Noch kein Account mit dieser Adresse – nach der Registrierung hier nochmal eintragen, dann wird die Person Schul-Admin.`,
  };
}

/**
 * Schulverzeichnis jetzt von Statistik Austria holen und abgleichen (wie scripts/schulverzeichnis.ts).
 * „trocken“: nur zählen, nichts schreiben. Eigene Verbindung, damit der Abgleich in EINER Transaktion läuft.
 */
export async function verzeichnisAktualisieren(_v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const trocken = formular.get("trocken") === "1";
  let q: { csv: string; ebene: string };
  try {
    q = await quelleHolen();
  } catch (e) {
    return { ok: false, text: `Statistik Austria war nicht erreichbar: ${e instanceof Error ? e.message : e}` };
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const r = await verzeichnisImportieren(client, { csv: q.csv, quelle: `${QUELLE_NAME}, ${q.ebene}`, stand: standAusEbene(q.ebene), trocken });
    const text = `${trocken ? "Trockenlauf (nichts geschrieben): " : ""}${r.neu} neu · ${r.geaendert} geändert · ${r.aufgelassen} aufgelassen · ${r.unveraendert} unverändert (${q.ebene}).`;
    if (!trocken) await protokollieren("info", "einstellungen", `Schulverzeichnis aktualisiert: ${text}`, wer(ich));
    revalidatePath("/admin/schulen");
    return { ok: true, text };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : String(e) };
  } finally {
    await client.end().catch(() => undefined);
  }
}

/* Adressen aus dem BEV-Adressregister (lib/schul-adressen.ts): Download über 100 MB und ein paar Millionen Zeilen –
 * läuft im Hintergrund weiter, das Ergebnis steht im Protokoll. Immer nur ein Lauf gleichzeitig (pro Server-Prozess). */
let adressenLaufen = false;

async function adressenImHintergrund(trocken: boolean, ich: { id: string; name: string }) {
  let zip: string | null = null;
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    const q = await quelleHolen(undefined, true);
    const z = await bevZipHolen();
    zip = z.datei;
    await client.connect();
    const r = await adressenImportieren(client, { zipDatei: z.datei, stichtag: z.stichtag, csv: q.csv, trocken });
    await protokollieren(
      "info",
      "einstellungen",
      `Schuladressen ${trocken ? "(Trockenlauf, nichts geschrieben) " : ""}aus dem BEV-Adressregister, Stichtag ${r.stichtag}: ${r.geaendert} geändert. ${r.hinweis}`,
      ich,
    );
  } catch (e) {
    await protokollieren("fehler", "einstellungen", `Schuladressen aus dem BEV-Adressregister fehlgeschlagen: ${e instanceof Error ? e.message : String(e)}`, ich);
  } finally {
    adressenLaufen = false;
    await client.end().catch(() => undefined);
    if (zip) await zipWeg(zip);
  }
}

/** Adressen (Straße, PLZ) aller Schulen aus dem BEV-Adressregister ergänzen – im Hintergrund, Ergebnis im Protokoll */
export async function adressenErgaenzen(_v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  if (adressenLaufen) return { ok: false, text: "Läuft schon – das Ergebnis kommt ins Protokoll." };
  adressenLaufen = true;
  void adressenImHintergrund(formular.get("trocken") === "1", wer(ich));
  return { ok: true, text: "Läuft im Hintergrund (ein paar Minuten). Das Ergebnis steht dann im Protokoll unter „Einstellungen“." };
}

/** Registrieren ohne Code erlauben (an) oder wie früher nur mit Code (aus) */
export async function offeneRegistrierungSpeichern(_v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const an = formular.get("offen") === "1";
  await offeneRegistrierungSetzen(an);
  await protokollieren("info", "einstellungen", `Registrieren ohne Code ${an ? "erlaubt" : "gesperrt (nur mit Code)"}`, wer(ich));
  revalidatePath("/admin/einladungen");
  revalidatePath("/registrieren");
  return { ok: true, text: an ? "Gespeichert: Registrieren geht auch ohne Code." : "Gespeichert: Registrieren nur mit Code." };
}

/** Etappe 3: KI-Monatsbudget der Schule in Dollar (schule.einstellungen.kiBudgetDollar; leer = keins) */
export async function kiBudgetSpeichern(schuleId: number, _v: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  schuleId = pruefeZahl(schuleId, "id");
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const roh = text(formular, "kiBudgetDollar").trim().replace(",", ".");
  let dollar: number | null = null;
  if (roh) {
    const n = Number(roh);
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return { ok: false, text: "Bitte einen Betrag in Dollar eingeben (oder leer lassen)." };
    dollar = Math.round(n * 100) / 100;
  }
  const s = await schuleZuId(schuleId);
  if (!s || !(await schulKiBudgetSetzen(schuleId, dollar))) return { ok: false, text: "Diese Schule gibt es nicht." };
  const betrag = dollar === null ? "keins" : `${dollar} $ pro Monat`;
  await protokollieren("info", "ki", `KI-Budget von ${s.name} (#${schuleId}): ${betrag}`, wer(ich), { schuleId });
  revalidatePath(`/admin/schulen/${schuleId}`);
  return { ok: true, text: dollar === null ? "Gespeichert: kein eigenes KI-Budget." : `Gespeichert: ${betrag}.` };
}
