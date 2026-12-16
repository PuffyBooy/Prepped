"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { demoAnlegen, demoBeenden, demoWeltLesen } from "@/lib/demo";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { botPruefen } from "@/lib/botschutz";
import { pruefeAuswahl } from "@/lib/eingaben";
import { funktionPflicht } from "@/lib/funktion-pflicht";

async function anmelden(benutzername: string, passwort: string) {
  await auth.api.signInUsername({ body: { username: benutzername, password: passwort }, headers: await headers() });
}

/** Demo starten: eigene Demo-Welt anlegen und als Schüler:in oder Lehrkraft anmelden. */
export async function demoStarten(rolle: "schueler" | "lehrkraft", bot?: { aufgabe: string; loesung: string }): Promise<{ fehler: string }> {
  await funktionPflicht("demo");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  rolle = pruefeAuswahl(rolle, ["schueler", "lehrkraft"] as const, "rolle");
  // legt Konten an: vorher Bot-Schutz (am Server)
  const botFehler = botPruefen({ aufgabe: bot?.aufgabe, loesung: bot?.loesung });
  if (botFehler) return { fehler: botFehler };
  const h = await headers();
  if (!versuchErlaubt(`demo:${ipAusHeadern(h)}`, 8, 60)) return { fehler: "Du hast gerade schon einige Demos gestartet. Bitte versuch es in einer Stunde wieder." };
  const ich = await nutzerLesen();
  if (ich?.demo) {
    // läuft schon eine: einfach dorthin
    redirect(rolle === "lehrkraft" ? "/unterricht" : "/");
  }
  const z = await demoAnlegen();
  if (!z) return { fehler: "Gerade probieren sehr viele die Demo aus. Bitte versuch es in ein paar Minuten nochmal." };
  if (ich) await auth.api.signOut({ headers: h }).catch(() => {});
  await anmelden(rolle === "lehrkraft" ? z.lehrer : z.schueler, z.passwort);
  await protokollieren("info", "konten", `Demo #${z.welt} gestartet (${rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in"})`);
  redirect(rolle === "lehrkraft" ? "/unterricht" : "/");
}

/** In der Demo zwischen Schüler:in und Lehrkraft wechseln. */
export async function demoWechseln(): Promise<void> {
  const ich = await nutzerLesen();
  if (!ich?.demo) redirect("/demo");
  const w = await demoWeltLesen(ich.demo);
  if (!w) redirect("/demo");
  const zurLehrkraft = ich.rolle === "mitglied";
  await auth.api.signOut({ headers: await headers() }).catch(() => {});
  await anmelden(zurLehrkraft ? w.lehrer : w.schueler, w.passwort);
  redirect(zurLehrkraft ? "/unterricht" : "/");
}

/** „Kostenlos starten“ aus der Demo (z. B. /hochladen): Demo beenden und zur Registrierung – angemeldet ginge das nicht. */
export async function demoZurRegistrierung(): Promise<void> {
  const ich = await nutzerLesen();
  if (ich?.demo) {
    await auth.api.signOut({ headers: await headers() }).catch(() => {});
    await demoBeenden(ich.demo);
  }
  redirect("/registrieren");
}

/** Demo beenden: abmelden und alles löschen. */
export async function demoBeendenAktion(): Promise<void> {
  const ich = await nutzerLesen();
  if (ich?.demo) {
    await auth.api.signOut({ headers: await headers() }).catch(() => {});
    await demoBeenden(ich.demo);
  }
  redirect("/");
}
