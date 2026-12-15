import "server-only";
import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, stoffSeite, stoffThema, themaInfo, user } from "@/lib/db/schema";
import { anzeigeNameSql } from "@/lib/nutzer-suche";
import { istMind14, schalterAn, schalterStufeAn } from "@/lib/schalter";
import { selbstBauenAn } from "@/lib/selbst-bauen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Schalter „klasse_teilen“: Schüler:innen teilen Lernseiten, die sie selbst gebaut haben („+ Hochladen“ / Baukasten,
 * thema_info.privat), mit einem Knopf auf „Mein Stoff“ selbst mit ihrer offiziellen Klasse – ohne Freigabe durch Admin
 * oder Lehrkraft, auf eigene Verantwortung. Technisch dasselbe wie „Für die Klasse freigeben“ im Admin
 * (lib/schueler-stoff-admin.ts): privat = false, klasseId = Klasse (Sichtbarkeit regelt lib/zugang.ts), dazu
 * selbstGeteiltAm = jetzt. Anders als beim Admin wird die eigene Prüfung NICHT zur Klassen-Prüfung (ein Termin, den eine
 * Schülerin selbst einträgt, soll nicht ungeprüft im Kalender der ganzen Klasse stehen).
 *
 * Schutz:
 *   - nur ab 14 (ausdrückliches „mindestens 14“, sonst zählt die Person wie unter 14 – UNTER14_AUS in lib/schalter.ts)
 *   - Haken „auf eigene Verantwortung“ vor dem Teilen; nur Themen mit mindestens einer fertigen Seite
 *   - jederzeit zurückziehen (Besitzer:in und Admin) – dann wieder „nur für dich“
 *   - Meldung „unpassend“ oder „Urheberrecht“ aus der Klasse zieht sofort zurück, bis der Admin es sich angesehen hat
 *   - die Lehrkräfte im Fach bekommen Bescheid (Postfach, lib/schueler-stoff-admin.ts neueSchuelerThemenFuerKurse)
 *   - Konto löschen löscht auch selbst geteilten Stoff (eigeneSchuelerThemenLoeschen)
 */

export type TeilenStand =
  /** Knopf zeigen */
  | { art: "an"; klassen: { id: number; name: string }[] }
  /** Schalter an, aber unter 14 bzw. Alter nicht angegeben: Hinweis statt Knopf */
  | { art: "unter14" }
  /** Schalter an, aber in keiner offiziellen Klasse */
  | { art: "keine_klasse" }
  | { art: "aus" };

/** Offizielle Klassen (art „klasse“), in denen die Person Schüler:in ist */
export async function eigeneKlassen(userId: string): Promise<{ id: number; name: string }[]> {
  const zeilen = await db
    .select({ id: klasse.id, name: klasse.name })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, userId), eq(klassenMitglied.rolle, "schueler"), eq(klasse.art, "klasse")));
  return zeilen.sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }));
}

/** Was „Mein Stoff“ zum Teilen zeigt */
export async function teilenStand(ich: AktuellerNutzer): Promise<TeilenStand> {
  if (ich.ansichtVon || !(await selbstBauenAn(ich))) return { art: "aus" };
  if (!(await schalterStufeAn("klasse_teilen", ich))) return { art: "aus" };
  if (!(await istMind14(ich.id))) return { art: "unter14" };
  if (!(await schalterAn("klasse_teilen", ich))) return { art: "aus" };
  const klassen = await eigeneKlassen(ich.id);
  return klassen.length ? { art: "an", klassen } : { art: "keine_klasse" };
}

/** Eigenes privates Thema mit der eigenen Klasse teilen. null = geklappt, sonst ein freundlicher Text */
export async function eigenesThemaTeilen(ich: AktuellerNutzer, themaId: string, klasseId: number): Promise<string | null> {
  const stand = await teilenStand(ich);
  if (stand.art === "unter14") return "Mit der Klasse teilen geht erst ab 14.";
  if (stand.art === "keine_klasse") return "Du bist in keiner Klasse – frag deine Lehrkraft.";
  if (stand.art !== "an") return "Mit der Klasse teilen ist nicht eingeschaltet.";
  if (!stand.klassen.some((k) => k.id === klasseId)) return "Das ist nicht deine Klasse.";
  const [info] = await db
    .select({ besitzerId: themaInfo.besitzerId, privat: themaInfo.privat })
    .from(themaInfo)
    .where(eq(themaInfo.themaId, themaId));
  if (!info || info.besitzerId !== ich.id || !info.privat) return "Dieses Thema kannst du nicht teilen.";
  const [fach, slug] = themaId.split("/");
  const [t] = await db
    .select({ sichtbar: stoffThema.sichtbar })
    .from(stoffThema)
    .where(and(eq(stoffThema.fach, fach ?? ""), eq(stoffThema.slug, slug ?? "")));
  const [s] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(stoffSeite)
    .where(and(eq(stoffSeite.themaId, themaId), eq(stoffSeite.sichtbar, true)));
  if (!t?.sichtbar || !s?.n) return "Die Lernseiten sind noch nicht fertig gebaut.";
  await db
    .update(themaInfo)
    .set({ privat: false, klasseId, fuerAlle: false, selbstGeteiltAm: new Date(), aktualisiertAm: new Date() })
    .where(and(eq(themaInfo.themaId, themaId), eq(themaInfo.besitzerId, ich.id), eq(themaInfo.privat, true)));
  return null;
}

/**
 * Selbst geteiltes Thema zurückziehen (wieder „nur für dich“). besitzerId = nur, wenn es dieser Person gehört (Knopf auf
 * „Mein Stoff“); ohne = Admin oder Meldung. Gibt zurück, ob etwas zurückgezogen wurde.
 */
export async function geteiltesThemaZurueckziehen(themaId: string, besitzerId?: string): Promise<boolean> {
  const r = await db
    .update(themaInfo)
    .set({ privat: true, klasseId: null, selbstGeteiltAm: null, aktualisiertAm: new Date() })
    .where(and(eq(themaInfo.themaId, themaId), isNotNull(themaInfo.selbstGeteiltAm), besitzerId ? eq(themaInfo.besitzerId, besitzerId) : undefined))
    .returning({ themaId: themaInfo.themaId });
  return r.length > 0;
}

/** Gründe, bei denen eine Meldung selbst geteilten Stoff sofort wieder verbirgt (bis der Admin entscheidet) */
const SOFORT_ZURUECK = new Set(["unpassend", "urheberrecht"]);

/** Nach einer Meldung auf einer Lernseite: selbst geteilten Stoff bei „unpassend“/„Urheberrecht“ zurückziehen */
export async function nachMeldung(themaId: string, grund: string, melderId: string): Promise<boolean> {
  if (!SOFORT_ZURUECK.has(grund)) return false;
  const [info] = await db.select({ besitzerId: themaInfo.besitzerId, am: themaInfo.selbstGeteiltAm }).from(themaInfo).where(eq(themaInfo.themaId, themaId));
  // die eigene Meldung der Besitzerin zählt nicht (sie kann selbst zurückziehen)
  if (!info?.am || info.besitzerId === melderId) return false;
  return geteiltesThemaZurueckziehen(themaId);
}

export type GeteiltesThema = {
  themaId: string;
  titel: string;
  seiten: number;
  klasse: string;
  person: { id: string; name: string; benutzername: string } | null;
  geteiltAm: Date;
};

/** Admin: alles, was Schüler:innen gerade selbst mit ihrer Klasse geteilt haben (ohne Demo-Welten), neueste zuerst */
export async function selbstGeteilteThemen(): Promise<GeteiltesThema[]> {
  const zeilen = await db
    .select({
      themaId: themaInfo.themaId,
      geteiltAm: themaInfo.selbstGeteiltAm,
      klasse: klasse.name,
      besitzerId: themaInfo.besitzerId,
      seiten: sql<number>`(select count(*)::int from ${stoffSeite} s where s.thema_id = ${themaInfo.themaId} and s.sichtbar)`,
      titel: sql<string>`(select t.titel from ${stoffThema} t where t.fach || '/' || t.slug = ${themaInfo.themaId})`,
    })
    .from(themaInfo)
    .innerJoin(klasse, eq(klasse.id, themaInfo.klasseId))
    .where(and(isNotNull(themaInfo.selbstGeteiltAm), sql`not exists (select 1 from "user" u where u.id = ${themaInfo.besitzerId} and u.demo_welt is not null)`))
    .orderBy(desc(themaInfo.selbstGeteiltAm))
    .limit(300);
  const ids = [...new Set(zeilen.map((z) => z.besitzerId).filter((x): x is string => Boolean(x)))];
  const personen = ids.length ? await db.select({ id: user.id, name: anzeigeNameSql, benutzername: user.username }).from(user).where(inArray(user.id, ids)) : [];
  return zeilen.map((z) => {
    const p = personen.find((x) => x.id === z.besitzerId);
    return {
      themaId: z.themaId,
      titel: z.titel ?? z.themaId,
      seiten: z.seiten,
      klasse: z.klasse,
      person: p ? { id: p.id, name: p.name, benutzername: p.benutzername ?? "" } : null,
      geteiltAm: z.geteiltAm as Date,
    };
  });
}

/** Ist dieses Thema von einer Schülerin/einem Schüler selbst geteilt? (Hinweis auf der Lernseite) */
export async function istSelbstGeteilt(themaId: string): Promise<boolean> {
  const [i] = await db.select({ am: themaInfo.selbstGeteiltAm }).from(themaInfo).where(eq(themaInfo.themaId, themaId));
  return Boolean(i?.am);
}
