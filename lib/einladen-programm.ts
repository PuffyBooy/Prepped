import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { einladeBelohnung, einladungWertung, plusGuthaben, user } from "@/lib/db/schema";
import { startphaseLesen } from "@/lib/plaene";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { personInSchule, schulNameSql, type SchulWahlWert } from "@/lib/schul-filter";

/**
 * Etappe 9 · Einladungs-Programm (Schalter „einladen_programm“). Baut auf den persönlichen Links aus Etappe 5 auf
 * (lib/einladungslinks.ts: Code, Cookie, user.eingeladenVon) – hier kommt dazu:
 *
 *   „Echt dabei“  Eine Einladung zählt erst, wenn die eingeladene Person ihre Mail bestätigt hat UND an LERNTAGE
 *                 verschiedenen Tagen innerhalb von FRIST_TAGE nach der Anmeldung gelernt hat (Lernseite geöffnet oder
 *                 Übung gemacht – dieselben Daten wie die Lerntage im Mini-Profil, lib/profil.ts). Unter 14 erst nach der
 *                 Zustimmung der Eltern.
 *   Leiter        1 / 3 / 5 / 10 echte Einladungen (STUFEN). Erreichte Stufen bleiben (einlade_belohnung).
 *   Guthaben      Plus-Tage werden nur gesammelt (plus_guthaben) und erst nach der Startphase einlösbar
 *                 (Vorgabe 1.9.2027, Einstellung im Admin unter Pläne). Bis dahin ist alles gratis – kein Bezahlen.
 *                 Eingeladene bekommen beim Registrieren BONUS_TAGE dazu.
 *   Schummeln     Beim Registrieren (einladungWerten): gleiches Gerät wie die einladende Person (Cookie prepped_geraet,
 *                 lib/geraet-merken.ts), Wegwerf-Mail, gleiche Mail-Adresse (Selbst-Einladung) → „verdacht“: zählt
 *                 erst nach Freigabe im Admin. Pro Monat zählen höchstens MONATS_GRENZE Einladungen, der Rest im
 *                 nächsten Monat. Gesperrte Konten und sich selbst einladen gehen schon in lib/einladungslinks.ts ins Leere.
 *
 * Gezählt wird beim Ansehen (Seite „Freunde einladen“, Admin) – einladungenAktualisieren() ist dafür gebaut, oft zu laufen.
 */

export const LERNTAGE = 3;
export const FRIST_TAGE = 14;
export const MONATS_GRENZE = 10;
export const BONUS_TAGE = 7;

export type Stufe = { leute: number; titel: string; belohnung: string; plusTage: number; plusText: string | null };

export const STUFEN: Stufe[] = [
  { leute: 1, titel: "Erste:r", belohnung: "Sticker „Erste:r“ und Profilrahmen", plusTage: 7, plusText: "1 Woche Plus" },
  { leute: 3, titel: "Profilfarben", belohnung: "Farbe für deinen Profilrahmen frei wählen", plusTage: 30, plusText: "1 Monat Plus" },
  { leute: 5, titel: "Botschafter:in", belohnung: "Sticker „Botschafter:in“ im Profil", plusTage: 0, plusText: null },
  { leute: 10, titel: "Abzeichen", belohnung: "Abzeichen „10 Freund:innen“ im Profil", plusTage: 90, plusText: "3 Monate Plus" },
];

/** Bekannte Wegwerf-Mail-Dienste (Auswahl, klein geschrieben). Auch Unter-Domains zählen (x.mailinator.com). */
const WEGWERF = [
  "mailinator.com",
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.de",
  "sharklasers.com",
  "grr.la",
  "yopmail.com",
  "yopmail.fr",
  "temp-mail.org",
  "tempmail.com",
  "tempmail.net",
  "tempmailo.com",
  "throwawaymail.com",
  "trashmail.com",
  "trashmail.de",
  "trash-mail.com",
  "wegwerfmail.de",
  "wegwerfmail.net",
  "einrot.com",
  "spambog.com",
  "spamgourmet.com",
  "dispostable.com",
  "maildrop.cc",
  "mailnesia.com",
  "getnada.com",
  "nada.email",
  "mohmal.com",
  "fakeinbox.com",
  "emailondeck.com",
  "mintemail.com",
  "mytemp.email",
  "tempr.email",
  "discard.email",
  "burnermail.io",
  "byom.de",
  "33mail.com",
  "spam4.me",
  "moakt.com",
];

/** Ist das eine Wegwerf-Adresse? (reine Funktion) */
export function wegwerfMail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return WEGWERF.some((w) => domain === w || domain.endsWith("." + w));
}

/** Mail-Adresse für den Vergleich: klein, ohne +Zusatz, bei Gmail ohne Punkte (lena.m+x@gmail.com = lenam@gmail.com) */
export function mailKern(email: string): string {
  const [lokal = "", domain = ""] = email.trim().toLowerCase().split("@");
  const ohnePlus = lokal.split("+")[0];
  const d = domain === "googlemail.com" ? "gmail.com" : domain;
  return `${d === "gmail.com" ? ohnePlus.replace(/\./g, "") : ohnePlus}@${d}`;
}

/** Monat in Wien als „2026-12“ */
function monatJetzt(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" }).slice(0, 7);
}

/** Ist das Programm für die einladende Person an? */
export async function programmAn(einlader: { id: string; rolle: string }): Promise<boolean> {
  return schalterAn("einladen_programm", einlader);
}

/** Ab wann das Guthaben eingelöst werden kann: Tag nach dem Ende der Startphase (YYYY-MM-DD) */
export async function guthabenAb(): Promise<string> {
  const s = await startphaseLesen();
  const d = new Date(`${s.bis}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Beim Registrieren über einen Link (lib/einladungslinks.ts einladungZuordnen, auch nach „Fast fertig“ mit Google):
 * Einladung bewerten und den Bonus für die eingeladene Person gutschreiben. Darf das Registrieren nie stören.
 * geraetName: Benutzername aus dem Cookie prepped_geraet dieses Browsers (wer sich hier zuletzt angemeldet hat).
 */
export async function einladungWerten(neueId: string, einladerId: string, geraetName: string | null): Promise<void> {
  try {
    const [neu] = await db.select({ email: user.email }).from(user).where(eq(user.id, neueId));
    const [ein] = await db
      .select({ email: user.email, name: sql<string>`coalesce(${user.displayUsername}, ${user.username}, '')`, rolle: user.role })
      .from(user)
      .where(eq(user.id, einladerId));
    if (!neu || !ein) return;
    const gruende: string[] = [];
    if (geraetName && geraetName.toLowerCase() === ein.name.toLowerCase()) gruende.push("gleiches Gerät wie die einladende Person");
    if (wegwerfMail(neu.email)) gruende.push(`Wegwerf-Mail (${neu.email.split("@")[1]})`);
    if (mailKern(neu.email) === mailKern(ein.email)) gruende.push("gleiche Mail-Adresse wie die einladende Person (Selbst-Einladung)");
    const verdacht = gruende.length ? gruende.join(", ") : null;
    await db
      .insert(einladungWertung)
      .values({ eingeladenerId: neueId, einladerId, status: verdacht ? "verdacht" : "ok", verdacht })
      .onConflictDoNothing();
    if (verdacht) await protokollieren("warnung", "einladungen", `Einladung von ${ein.name} markiert: ${verdacht}`, { id: einladerId, name: ein.name });
    if (await programmAn({ id: einladerId, rolle: ein.rolle })) {
      await db
        .insert(plusGuthaben)
        .values({ userId: neueId, tage: BONUS_TAGE, grund: `Eingeladen von @${ein.name}`, quelle: "eingeladen" })
        .onConflictDoNothing();
    }
  } catch (f) {
    console.error("[einladen-programm] werten:", f);
  }
}

/* ------------------------------ Zählen ------------------------------ */

type RohZeile = {
  id: string;
  vorname: string;
  benutzername: string | null;
  created_at: string;
  email_verified: boolean;
  eltern_fehlt: boolean;
  status: string;
  verdacht: string | null;
  echt_am: string | null;
  gezaehlt_monat: string | null;
  lerntage: number;
};

/** Alle Einladungen einer Person mit Lerntagen in der Frist (seitenaufruf/uebungs_versuch haben RLS → als System) */
async function rohListe(einladerId: string): Promise<RohZeile[]> {
  const frist = sql.raw(`interval '${FRIST_TAGE} days'`);
  const r = await alsSystem(async () =>
    // await hier drin: die Abfrage startet erst beim Warten – sonst liefe sie außerhalb von alsSystem (RLS)
    await db.execute<RohZeile>(sql`
      select n.id, n.vorname, coalesce(n.display_username, n.username) as benutzername, n.created_at, n.email_verified,
        (n.mind14 is false and n.eltern_ok_am is null) as eltern_fehlt,
        coalesce(w.status, 'ok') as status, w.verdacht, w.echt_am, w.gezaehlt_monat,
        (select count(distinct t)::int from (
          select (s.erstellt_am at time zone 'Europe/Vienna')::date as t from seitenaufruf s
            where s.user_id = n.id and s.erstellt_am >= n.created_at and s.erstellt_am < n.created_at + ${frist}
          union
          select (v.erstellt_am at time zone 'Europe/Vienna')::date from uebungs_versuch v
            where v.user_id = n.id and v.erstellt_am >= n.created_at and v.erstellt_am < n.created_at + ${frist}
        ) tage) as lerntage
      from "user" n
      left join einladung_wertung w on w.eingeladener_id = n.id
      where n.eingeladen_von = ${einladerId}
      order by n.created_at desc
    `),
  );
  return r.rows.map((z) => ({ ...z, lerntage: Number(z.lerntage), email_verified: Boolean(z.email_verified), eltern_fehlt: Boolean(z.eltern_fehlt) }));
}

const zaehltStatus = (s: string) => s === "ok" || s === "frei";
const erfuellt = (z: RohZeile) => z.email_verified && !z.eltern_fehlt && z.lerntage >= LERNTAGE;

/**
 * Stand neu ausrechnen: neue „echt dabei“ vermerken, im Monat zählen (Obergrenze), Stufen und Guthaben gutschreiben.
 * Gibt die aktuelle Liste zurück.
 */
export async function einladungenAktualisieren(einladerId: string): Promise<RohZeile[]> {
  const liste = await rohListe(einladerId);
  const monat = monatJetzt();
  let imMonat = liste.filter((z) => z.gezaehlt_monat === monat).length;
  for (const z of liste) {
    if (!zaehltStatus(z.status) || z.gezaehlt_monat || !erfuellt(z)) continue;
    const zaehltJetzt = imMonat < MONATS_GRENZE;
    if (zaehltJetzt) imMonat++;
    const echtAm = z.echt_am ? new Date(z.echt_am) : new Date();
    await db
      .insert(einladungWertung)
      .values({ eingeladenerId: z.id, einladerId, status: z.status, echtAm, gezaehltMonat: zaehltJetzt ? monat : null })
      .onConflictDoUpdate({ target: einladungWertung.eingeladenerId, set: { echtAm, ...(zaehltJetzt ? { gezaehltMonat: monat } : {}) } });
    z.echt_am = echtAm.toISOString();
    if (zaehltJetzt) z.gezaehlt_monat = monat;
  }
  const echt = liste.filter((z) => zaehltStatus(z.status) && z.gezaehlt_monat).length;
  const erreicht = STUFEN.filter((s) => echt >= s.leute);
  if (erreicht.length) {
    const neu = await db
      .insert(einladeBelohnung)
      .values(erreicht.map((s) => ({ userId: einladerId, stufe: s.leute })))
      .onConflictDoNothing()
      .returning({ stufe: einladeBelohnung.stufe });
    const plus = erreicht.filter((s) => s.plusTage > 0);
    if (plus.length) {
      await db
        .insert(plusGuthaben)
        .values(plus.map((s) => ({ userId: einladerId, tage: s.plusTage, grund: `Stufe ${s.leute}: ${s.leute === 1 ? "1 echte Einladung" : `${s.leute} echte Einladungen`}`, quelle: `stufe:${s.leute}` })))
        .onConflictDoNothing();
    }
    if (neu.length) {
      const [u] = await db.select({ name: sql<string>`coalesce(${user.displayUsername}, ${user.username}, '')` }).from(user).where(eq(user.id, einladerId));
      await protokollieren("info", "einladungen", `${u?.name ?? "?"} hat Stufe ${neu.map((n) => n.stufe).join(", ")} der Einladungs-Leiter erreicht`, { id: einladerId, name: u?.name ?? "" });
    }
  }
  return liste;
}

/* ------------------------------ Für die Seite „Freunde einladen“ ------------------------------ */

export type EinladungZustand = "echt" | "monat" | "laeuft" | "abgelaufen" | "pruefung" | "gesperrt";

export type MeineEinladung = {
  id: string;
  vorname: string;
  /**
   * Anmeldung fertig (Mail bestätigt und – unter 14 – Eltern-Zustimmung da). Bewusst nur EIN Wert: die einladende Person
   * soll nicht erfahren, ob jemand unter 14 ist (Versprechen auf /eingeladen: Vorname, Anmeldung fertig, Lerntage).
   */
  startklar: boolean;
  lerntage: number;
  /** Tage, die von der Frist noch übrig sind (0 = vorbei) */
  tageRest: number;
  zustand: EinladungZustand;
};

export type Programmstand = {
  einladungen: MeineEinladung[];
  echt: number;
  erreicht: number[];
  naechste: Stufe | null;
  guthabenTage: number;
  guthaben: { tage: number; grund: string }[];
  guthabenAb: string;
  rahmen: string | null;
};

function zustandVon(z: RohZeile): { zustand: EinladungZustand; tageRest: number } {
  const ende = new Date(z.created_at).getTime() + FRIST_TAGE * 86_400_000;
  const tageRest = Math.max(0, Math.ceil((ende - Date.now()) / 86_400_000));
  if (z.status === "gesperrt") return { zustand: "gesperrt", tageRest };
  if (z.status === "verdacht") return { zustand: "pruefung", tageRest };
  if (z.gezaehlt_monat) return { zustand: "echt", tageRest };
  if (erfuellt(z)) return { zustand: "monat", tageRest };
  // Lerntage zählen nur in der Frist; die Mail kann man auch danach noch bestätigen
  return { zustand: tageRest === 0 && z.lerntage < LERNTAGE ? "abgelaufen" : "laeuft", tageRest };
}

/** Guthaben einer Person (alle Gutschriften, noch nicht eingelöst) */
export async function guthabenVon(userId: string): Promise<{ tage: number; grund: string }[]> {
  return db
    .select({ tage: plusGuthaben.tage, grund: plusGuthaben.grund })
    .from(plusGuthaben)
    .where(and(eq(plusGuthaben.userId, userId), sql`${plusGuthaben.eingeloestAm} is null`))
    .orderBy(plusGuthaben.erstelltAm);
}

/** Erreichte Stufen (1, 3, 5, 10) */
export async function stufenVon(userId: string): Promise<number[]> {
  const z = await db.select({ s: einladeBelohnung.stufe }).from(einladeBelohnung).where(eq(einladeBelohnung.userId, userId));
  return z.map((x) => x.s).sort((a, b) => a - b);
}

/** Alles für die Seite „Freunde einladen“ (zählt dabei neu) */
export async function programmstand(userId: string): Promise<Programmstand> {
  const liste = await einladungenAktualisieren(userId);
  const [erreicht, guthaben, ab, [u]] = await Promise.all([
    stufenVon(userId),
    guthabenVon(userId),
    guthabenAb(),
    db.select({ rahmen: user.profilRahmen }).from(user).where(eq(user.id, userId)),
  ]);
  const echt = liste.filter((z) => zaehltStatus(z.status) && z.gezaehlt_monat).length;
  return {
    einladungen: liste.map((z) => ({
      id: z.id,
      vorname: z.vorname.trim().split(/\s+/)[0] || "Jemand",
      startklar: z.email_verified && !z.eltern_fehlt,
      lerntage: Math.min(z.lerntage, LERNTAGE),
      ...zustandVon(z),
    })),
    echt,
    erreicht,
    naechste: STUFEN.find((s) => s.leute > echt) ?? null,
    guthabenTage: guthaben.reduce((n, g) => n + g.tage, 0),
    guthaben,
    guthabenAb: ab,
    rahmen: u?.rahmen ?? null,
  };
}

/** Profil-Sticker und Rahmen einer Person (Mini-Profil, Konto) – nur, wenn der Schalter für die Person, die schaut, an ist */
export async function profilSchmuck(userId: string): Promise<{ stufen: number[]; rahmen: string | null }> {
  const stufen = await stufenVon(userId);
  if (!stufen.length) return { stufen, rahmen: null };
  const [u] = await db.select({ rahmen: user.profilRahmen }).from(user).where(eq(user.id, userId));
  return { stufen, rahmen: stufen.includes(3) && u?.rahmen ? u.rahmen : "limette" };
}

/* ------------------------------ Admin ------------------------------ */

export const PROGRAMM_SORTIERUNG = ["datum", "eingeladen", "einlader", "schule", "lerntage", "status"] as const;
export type ProgrammSortierung = (typeof PROGRAMM_SORTIERUNG)[number];

export type ProgrammZeile = {
  id: string;
  kurzId: string;
  benutzername: string | null;
  vorname: string;
  nachname: string;
  einladerId: string;
  einladerKurzId: string;
  einlader: string | null;
  schule: string | null;
  datum: Date;
  mailOk: boolean;
  lerntage: number;
  status: string;
  verdacht: string | null;
  echt: boolean;
};

/**
 * Alle Einladungen über persönliche Links (neueste zuerst, höchstens n). Filter: Schule der EINLADENDEN Person,
 * nur verdächtige. Lerntage wie oben (in der Frist).
 */
export async function programmListe(
  n = 200,
  { schule = null, nach = "datum", auf = false, nurVerdacht = false }: { schule?: SchulWahlWert; nach?: ProgrammSortierung; auf?: boolean; nurVerdacht?: boolean } = {},
): Promise<ProgrammZeile[]> {
  const frist = sql.raw(`interval '${FRIST_TAGE} days'`);
  const richtung = sql.raw(auf ? "asc" : "desc");
  const ordnung =
    nach === "eingeladen"
      ? sql`lower(coalesce(n.username, n.name)) ${richtung}`
      : nach === "einlader"
        ? sql`lower(coalesce(e.username, e.name)) ${richtung}, n.created_at desc`
        : nach === "schule"
          ? sql`schule ${richtung} nulls last, n.created_at desc`
          : nach === "lerntage"
            ? sql`lerntage ${richtung}, n.created_at desc`
            : nach === "status"
              ? sql`status ${richtung}, n.created_at desc`
              : sql`n.created_at ${richtung}`;
  const r = await alsSystem(async () =>
    // await hier drin: die Abfrage startet erst beim Warten – sonst liefe sie außerhalb von alsSystem (RLS)
    await db.execute<{
      id: string;
      kurz_id: string;
      username: string | null;
      vorname: string;
      nachname: string;
      einlader_id: string;
      einlader_kurz_id: string;
      einlader: string | null;
      schule: string | null;
      created_at: string;
      email_verified: boolean;
      lerntage: number;
      status: string;
      verdacht: string | null;
      gezaehlt_monat: string | null;
    }>(sql`
      select n.id, n.kurz_id, coalesce(n.display_username, n.username) as username, n.vorname, n.nachname,
        e.id as einlader_id, e.kurz_id as einlader_kurz_id, coalesce(e.display_username, e.username) as einlader,
        ${schulNameSql(sql`e.id`)} as schule, n.created_at, n.email_verified,
        coalesce(w.status, 'ok') as status, w.verdacht, w.gezaehlt_monat,
        (select count(distinct t)::int from (
          select (s.erstellt_am at time zone 'Europe/Vienna')::date as t from seitenaufruf s
            where s.user_id = n.id and s.erstellt_am >= n.created_at and s.erstellt_am < n.created_at + ${frist}
          union
          select (v.erstellt_am at time zone 'Europe/Vienna')::date from uebungs_versuch v
            where v.user_id = n.id and v.erstellt_am >= n.created_at and v.erstellt_am < n.created_at + ${frist}
        ) tage) as lerntage
      from "user" n
      join "user" e on e.id = n.eingeladen_von
      left join einladung_wertung w on w.eingeladener_id = n.id
      where ${personInSchule(sql`e.id`, schule) ?? sql`true`}
        and ${nurVerdacht ? sql`w.status = 'verdacht'` : sql`true`}
      order by ${ordnung}
      limit ${n}
    `),
  );
  return r.rows.map((z) => ({
    id: z.id,
    kurzId: z.kurz_id,
    benutzername: z.username,
    vorname: z.vorname,
    nachname: z.nachname,
    einladerId: z.einlader_id,
    einladerKurzId: z.einlader_kurz_id,
    einlader: z.einlader,
    schule: z.schule,
    datum: new Date(z.created_at),
    mailOk: Boolean(z.email_verified),
    lerntage: Number(z.lerntage),
    status: z.status,
    verdacht: z.verdacht,
    echt: Boolean(z.gezaehlt_monat) && zaehltStatus(z.status),
  }));
}

/** Kacheln: Einladungen (30 Tage), echt dabei, erreichte Stufen, verdächtig/gesperrt */
export async function programmSummen(): Promise<{ letzte30: number; gesamt: number; echt: number; stufen: number; verdacht: number; gesperrt: number }> {
  const [a] = await db
    .select({
      gesamt: sql<number>`count(*)::int`,
      letzte30: sql<number>`count(*) filter (where ${user.createdAt} > now() - interval '30 days')::int`,
    })
    .from(user)
    .where(sql`${user.eingeladenVon} is not null`);
  const [b] = await db
    .select({
      echt: sql<number>`count(*) filter (where ${einladungWertung.gezaehltMonat} is not null and ${einladungWertung.status} in ('ok', 'frei'))::int`,
      verdacht: sql<number>`count(*) filter (where ${einladungWertung.status} = 'verdacht')::int`,
      gesperrt: sql<number>`count(*) filter (where ${einladungWertung.status} = 'gesperrt')::int`,
    })
    .from(einladungWertung);
  const [c] = await db.select({ n: sql<number>`count(*)::int` }).from(einladeBelohnung);
  return { gesamt: a?.gesamt ?? 0, letzte30: a?.letzte30 ?? 0, echt: b?.echt ?? 0, verdacht: b?.verdacht ?? 0, gesperrt: b?.gesperrt ?? 0, stufen: c?.n ?? 0 };
}

/** Admin: verdächtige (oder jede) Einladung freigeben oder sperren */
export async function wertungSetzen(eingeladenerIds: string[], status: "frei" | "gesperrt", admin: { id: string; name: string }) {
  if (!eingeladenerIds.length) return;
  const personen = await db.select({ id: user.id, einlader: user.eingeladenVon }).from(user).where(inArray(user.id, eingeladenerIds));
  for (const p of personen) {
    if (!p.einlader) continue;
    await db
      .insert(einladungWertung)
      .values({ eingeladenerId: p.id, einladerId: p.einlader, status, geprueftVon: admin.id, geprueftAm: new Date() })
      .onConflictDoUpdate({ target: einladungWertung.eingeladenerId, set: { status, geprueftVon: admin.id, geprueftAm: new Date() } });
    // freigegeben: gleich nachzählen (Stufen und Guthaben)
    if (status === "frei") await einladungenAktualisieren(p.einlader);
  }
  await protokollieren("info", "einladungen", `${eingeladenerIds.length} Einladung(en) ${status === "frei" ? "freigegeben" : "gesperrt"}`, admin);
}
