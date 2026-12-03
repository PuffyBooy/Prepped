"use server";
/**
 * Server-Funktionen für Gruppen. Jede prüft zuerst, wer eingeloggt ist, und holt sich die Rechte an EINER Stelle:
 * lib/gruppen.ts (gruppenRechte / gruppePruefen).
 */
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { codeErneuern } from "@/lib/klassen";
import { pruefeAuswahl, pruefeFormular, pruefeText, pruefeWahr, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import {
  ausGruppe,
  gruppeAnlegen,
  gruppeLoeschen,
  gruppenAdminSetzen,
  gruppenPruefungAnlegen,
  gruppenRechteSetzen,
  gruppePruefen,
  gruppeUmbenennen,
  gruppeVerknuepfen,
  mitCodeBeitreten,
  offizielleKlassenDerPerson,
  pruefungLoeschen,
  pruefungNurInGruppe,
} from "@/lib/gruppen";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { pruefungsThemenAuswahl, themenZurWahl } from "@/lib/pruefungskalender";
import { inhaltOptionen } from "@/lib/zugang";
import { protokollieren } from "@/lib/protokoll";
import { pruefungSchema } from "@/lib/pruefungen";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { gruppenPfadVon, gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

export type Ergebnis = { ok: boolean; text: string; /** danach dorthin (z. B. die neue Gruppe) */ ziel?: string };

function neuLaden(klasseId?: number) {
  revalidatePath("/gruppen");
  if (klasseId) gruppenSeitenNeuLaden();
}

/** Hat es geklappt und gibt es ein Ziel (neue Gruppe, beigetreten, gelöscht …), geht es dorthin – sonst die Meldung zurück */
function weiter(e: Ergebnis): Ergebnis {
  if (e.ok && e.ziel) redirect(e.ziel);
  return e;
}

/** Gemeinsamer Rahmen: angemeldet, keine Demo, Fehler als Text zurück */
async function sicher(ort: string, f: (ich: Awaited<ReturnType<typeof nutzerPflicht>>) => Promise<Ergebnis>): Promise<Ergebnis> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  try {
    return await f(ich);
  } catch (e) {
    return { ok: false, text: fehlerText(e, ort) };
  }
}

/** Neue Gruppe anlegen (Formularfeld "name") – wer sie anlegt, ist Gruppen-Admin */
export async function gruppeAnlegenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  pruefeFormular(formular);
  return weiter(
    await sicher("gruppen", async (ich) => {
      if (!versuchErlaubt(`gruppe-neu:${ich.id}`, 10, 24 * 60)) return { ok: false, text: "Du hast heute schon viele Gruppen angelegt. Morgen geht's weiter." };
      const id = await gruppeAnlegen(ich, pruefeText(formular.get("name") ?? "", "name", 200));
      await protokollieren("info", "klassen", `${ich.benutzername} hat eine Gruppe angelegt (#${id})`, { id: ich.id, name: ich.benutzername });
      neuLaden(id);
      return { ok: true, text: "Gruppe angelegt.", ziel: (await gruppenPfadVon(id)) ?? "/gruppen" };
    }),
  );
}

/** Code einlösen (Gruppe, Klasse oder Zugangscode einer Einladung) – danach in die Gruppe */
export async function gruppeBeitretenAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  pruefeFormular(formular);
  return weiter(
    await sicher("gruppen", async (ich) => {
      // gegen Durchprobieren von Codes (gleiche Grenzen wie „Klasse beitreten“)
      if (!versuchErlaubt(`beitreten:${ich.id}`, 10, 15) || !versuchErlaubt(`beitreten-ip:${ipAusHeadern(await headers())}`, 30, 15)) {
        return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
      }
      const z = await mitCodeBeitreten(ich, pruefeText(formular.get("code") ?? "", "code", 40));
      if (z.ok) revalidatePath("/", "layout");
      return { ok: z.ok, text: z.text, ziel: z.ok && z.klasseId ? ((await gruppenPfadVon(z.klasseId)) ?? undefined) : undefined };
    }),
  );
}

export async function gruppeUmbenennenAktion(klasseId: number, name: string, schuljahr: string): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  name = pruefeText(name, "name", 200);
  schuljahr = pruefeText(schuljahr, "schuljahr", 40);
  return weiter(
    await sicher("gruppen", async (ich) => {
      await gruppePruefen(ich, klasseId, "umbenennen");
      const vorher = await gruppenPfadVon(klasseId);
      await gruppeUmbenennen(klasseId, name, schuljahr);
      neuLaden(klasseId);
      // Etappe 8: der Link hängt am Namen – geändert, dann gleich auf den neuen (der alte leitet weiter, lib/gruppen-link.ts)
      const nachher = await gruppenPfadVon(klasseId);
      return { ok: true, text: "Gespeichert.", ziel: nachher && nachher !== vorher ? nachher : undefined };
    }),
  );
}

/** Löschen – nur mit dem Namen der Gruppe als Bestätigung (die Seite fragt danach) */
export async function gruppeLoeschenAktion(klasseId: number, bestaetigung: string): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  bestaetigung = pruefeText(bestaetigung, "bestaetigung", 200);
  return weiter(
    await sicher("gruppen", async (ich) => {
      const { g } = await gruppePruefen(ich, klasseId, "loeschen");
      if (bestaetigung.trim() !== g.name) throw new NutzerFehler(`Zum Löschen bitte genau „${g.name}“ eintippen.`);
      await gruppeLoeschen(klasseId);
      await protokollieren("info", "klassen", `${ich.benutzername} hat die Gruppe #${klasseId} gelöscht`, { id: ich.id, name: ich.benutzername });
      neuLaden();
      return { ok: true, text: "Gruppe gelöscht.", ziel: "/gruppen" };
    }),
  );
}

export async function gruppeVerlassenAktion(klasseId: number): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  return weiter(
    await sicher("gruppen", async (ich) => {
      await gruppePruefen(ich, klasseId, "verlassen");
      await ausGruppe(klasseId, ich.id);
      neuLaden(klasseId);
      revalidatePath("/", "layout");
      return { ok: true, text: "Du bist aus der Gruppe ausgetreten.", ziel: "/gruppen" };
    }),
  );
}

export async function mitgliedEntfernenAktion(klasseId: number, userId: string): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  userId = pruefeText(userId, "userId", 100);
  return sicher("gruppen", async (ich) => {
    await gruppePruefen(ich, klasseId, "mitgliederVerwalten");
    if (userId === ich.id) throw new NutzerFehler("Dich selbst nimmst du mit „Gruppe verlassen“ heraus.");
    await ausGruppe(klasseId, userId);
    neuLaden(klasseId);
    return { ok: true, text: "Aus der Gruppe genommen." };
  });
}

export async function gruppenAdminAktion(klasseId: number, userId: string, admin: boolean): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  userId = pruefeText(userId, "userId", 100);
  admin = pruefeWahr(admin, "admin");
  return sicher("gruppen", async (ich) => {
    await gruppePruefen(ich, klasseId, "mitgliederVerwalten");
    await gruppenAdminSetzen(klasseId, userId, admin);
    neuLaden(klasseId);
    return { ok: true, text: admin ? "Ist jetzt Gruppen-Admin." : "Ist jetzt normales Mitglied." };
  });
}

export async function gruppenCodeNeuAktion(klasseId: number): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  return sicher("gruppen", async (ich) => {
    const { g } = await gruppePruefen(ich, klasseId, "mitgliederVerwalten");
    if (g.art !== "gruppe") throw new NutzerFehler("Den Klassen-Code ändert die Lehrkraft unter Unterricht.");
    await codeErneuern(klasseId);
    neuLaden(klasseId);
    return { ok: true, text: "Neuer Code. Der alte und der alte Link gelten nicht mehr." };
  });
}

export async function gruppenRechteAktion(klasseId: number, einladen: string, pruefungen: string): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  const e = pruefeAuswahl(einladen, ["alle", "admins"] as const, "einladen");
  const p = pruefeAuswahl(pruefungen, ["alle", "admins"] as const, "pruefungen");
  return sicher("gruppen", async (ich) => {
    await gruppePruefen(ich, klasseId, "mitgliederVerwalten");
    await gruppenRechteSetzen(klasseId, { einladen: e, pruefungen: p });
    neuLaden(klasseId);
    return { ok: true, text: "Gespeichert." };
  });
}

/** Mit einer offiziellen Klasse verknüpfen, in der man selbst ist (null = Verknüpfung lösen) */
export async function gruppeVerknuepfenAktion(klasseId: number, mitKlasseId: number | null): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  mitKlasseId = pruefeZahlOderNull(mitKlasseId, "mitKlasseId");
  return sicher("gruppen", async (ich) => {
    await gruppePruefen(ich, klasseId, "verknuepfen");
    if (mitKlasseId !== null && !(await offizielleKlassenDerPerson(ich.id)).some((k) => k.id === mitKlasseId)) {
      throw new NutzerFehler("Verknüpfen geht nur mit einer Klasse, in der du selbst bist.");
    }
    await gruppeVerknuepfen(klasseId, mitKlasseId);
    neuLaden(klasseId);
    return { ok: true, text: mitKlasseId ? "Mit der Klasse verknüpft. Die Inhalte bleiben in der Gruppe." : "Verknüpfung gelöst." };
  });
}

/** Prüfung/Termin für die Gruppe eintragen (Felder: fach, art, titel, datum, notiz, themen – mehrfach, optional) */
export async function gruppenPruefungAktion(klasseId: number, _vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  pruefeFormular(formular);
  return sicher("gruppen", async (ich) => {
    await gruppePruefen(ich, klasseId, "pruefungen");
    const g = pruefungSchema.safeParse({
      art: formular.get("art"),
      titel: formular.get("titel"),
      datum: formular.get("datum"),
      notiz: String(formular.get("notiz") ?? ""),
      themen: [],
    });
    if (!g.success) return { ok: false, text: "Bitte Art, Titel (bis 80 Zeichen) und Datum angeben." };
    const fach = String(formular.get("fach") ?? "");
    if (!(await fachNamen()).has(fach)) return { ok: false, text: "Bitte ein Fach wählen." };
    // Prüfungskalender: angekreuzte Themen (nur Stoff, den die Person sieht, und kein Lernstoff anderer Gruppen)
    const roh = formular.getAll("themen");
    const themen = roh.length ? pruefungsThemenAuswahl(roh, themenZurWahl(await faecherLesen(await inhaltOptionen(ich)), await themaInfosLesen(), klasseId), fach) : [];
    await gruppenPruefungAnlegen(klasseId, ich.id, { ...g.data, fach, themen });
    neuLaden(klasseId);
    revalidatePath("/pruefungen");
    return { ok: true, text: "Eingetragen." };
  });
}

/** Prüfung der Gruppe löschen: wer sie eingetragen hat oder der Gruppen-Admin */
export async function gruppenPruefungLoeschenAktion(klasseId: number, pruefungId: number): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  klasseId = pruefeZahl(klasseId, "klasseId");
  pruefungId = pruefeZahl(pruefungId, "pruefungId");
  return sicher("gruppen", async (ich) => {
    const { rechte } = await gruppePruefen(ich, klasseId, "sehen");
    const p = await pruefungNurInGruppe(pruefungId, klasseId);
    if (!p) throw new NutzerFehler("Diese Prüfung gehört nicht (nur) zu dieser Gruppe.");
    if (!rechte.mitgliederVerwalten && !(rechte.pruefungen && p.von === ich.id))
      throw new NutzerFehler("Löschen darf, wer sie eingetragen hat, oder der Gruppen-Admin.");
    await pruefungLoeschen(pruefungId);
    neuLaden(klasseId);
    revalidatePath("/pruefungen");
    return { ok: true, text: "Gelöscht." };
  });
}
