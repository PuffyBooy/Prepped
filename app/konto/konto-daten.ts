import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { bildFarbeOder, type BildFarbe } from "@/lib/konto-bereiche";
import { avatarLesen, type Avatar } from "@/lib/avatar";
import { schalterAn } from "@/lib/schalter";
import { abmeldungenLesen, ERINNERUNG_ARTEN, type ErinnerungArt } from "@/lib/erinnerungen";
import { klassenDerLehrkraft, klassenDesSchuelers } from "@/lib/klassen";
import { passkeysVon } from "@/lib/passkeys";
import { planVon } from "@/lib/plaene";
import { schulenDerPerson } from "@/lib/schulen";
import { nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { zweiFaktorAn } from "@/lib/zwei-faktor";

/**
 * Konto neu: Daten, die mehrere Konto-Seiten brauchen (Menü links, Übersicht, Bereiche). cache = pro Anfrage nur einmal
 * aus der Datenbank, auch wenn Layout und Seite beide fragen.
 */

export const ROLLE_TEXT = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" } as const;

export const kontoNutzer = cache(async (): Promise<AktuellerNutzer> => nutzerPflicht());

export const bildFarbeVon = cache(async (userId: string): Promise<BildFarbe> => {
  const [z] = await db.select({ f: user.bildFarbe }).from(user).where(eq(user.id, userId));
  return bildFarbeOder(z?.f);
});

/** Etappe 8: Avatar (nur mit Schalter „avatar“) – an: Schalter an, avatar: gespeicherter Avatar oder null */
export const kontoAvatar = cache(async (n: AktuellerNutzer): Promise<{ an: boolean; avatar: Avatar | null }> => {
  const an = await schalterAn("avatar", n);
  if (!an) return { an, avatar: null };
  const [z] = await db.select({ a: user.avatar }).from(user).where(eq(user.id, n.id));
  return { an, avatar: avatarLesen(z?.a) };
});

export const kontoSchulen = cache(async (userId: string) => schulenDerPerson(userId));

/** Klassen der Person (der Admin sieht hier keine – ihm „gehören“ sonst alle Klassen) */
export const kontoKlassen = cache(async (n: AktuellerNutzer): Promise<{ id: number; name: string }[]> =>
  n.rolle === "admin" && !n.demo ? [] : n.rolle !== "mitglied" ? klassenDerLehrkraft(n) : klassenDesSchuelers(n.id),
);

/** Erinnerungs-Arten, die diese Person sieht (Lehrkraft-Erinnerung nur für Lehrkräfte, Plan-Hinweis nicht für den Admin) */
export function erinnerungsArten(n: Pick<AktuellerNutzer, "rolle">): ErinnerungArt[] {
  return (Object.keys(ERINNERUNG_ARTEN) as ErinnerungArt[]).filter((a) => (a === "lehrkraft" ? n.rolle !== "mitglied" : a === "plan" ? n.rolle !== "admin" : true));
}

export type CheckPunkt = { schluessel: string; text: string; erledigt: boolean; href: string; bereich: string };

/**
 * Konto-Check: was das Konto vollständig und gut geschützt macht. Beim „Als Nutzer ansehen“ und in der Demo ohne
 * Passkey und Zwei-Faktor (die gibt es dort nicht).
 */
export const kontoCheck = cache(async (n: AktuellerNutzer): Promise<CheckPunkt[]> => {
  const sicherheitDa = !n.ansichtVon && !n.demo;
  const [abgemeldet, schulen, passkeys, zweiFaktor] = await Promise.all([
    abmeldungenLesen(n.id),
    n.rolle === "admin" ? Promise.resolve([]) : kontoSchulen(n.id),
    sicherheitDa ? passkeysVon(n.id) : Promise.resolve([]),
    sicherheitDa ? zweiFaktorAn(n.id) : Promise.resolve(false),
  ]);
  const punkte: CheckPunkt[] = [
    {
      schluessel: "email",
      text: n.email ? "E-Mail bestätigen" : "E-Mail-Adresse eintragen",
      erledigt: Boolean(n.email && n.emailBestaetigt),
      href: "/konto/sicherheit#e-mail",
      bereich: "sicherheit",
    },
  ];
  if (n.rolle !== "admin") punkte.push({ schluessel: "schule", text: "Schule wählen", erledigt: schulen.length > 0, href: "/konto/schule#schulen", bereich: "schule" });
  punkte.push({
    schluessel: "erinnerungen",
    text: "Erinnerungen per Mail",
    erledigt: Boolean(n.email) && erinnerungsArten(n).some((a) => !abgemeldet.has(a)),
    href: "/konto/benachrichtigungen#erinnerungen",
    bereich: "benachrichtigungen",
  });
  if (sicherheitDa) {
    punkte.push({ schluessel: "passkey", text: "Passkey hinzufügen", erledigt: passkeys.length > 0, href: "/konto/sicherheit#passkeys", bereich: "sicherheit" });
    punkte.push({ schluessel: "zwei-faktor", text: "Zwei-Faktor einschalten", erledigt: zweiFaktor, href: "/konto/sicherheit#zwei-faktor", bereich: "sicherheit" });
  }
  return punkte;
});

export const kontoPlan = cache(async (n: AktuellerNutzer) => planVon(n));
