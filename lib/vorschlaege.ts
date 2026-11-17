import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { stoffVorschlag, user } from "@/lib/db/schema";
import { bloeckeSchema, type Block } from "@/lib/bloecke";
import { seiteLesen, seiteSpeichern } from "@/lib/stoff";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Vorschläge von Lehrkräften für den allgemeinen Stoff (der niemandem gehört).
 * Lehrkräfte ändern ihn nicht direkt: sie schicken eine neue Fassung einer Seite oder einen Hinweis,
 * der Admin sieht den Unterschied und gibt frei (dann gilt es für alle) oder lehnt ab.
 */

export async function offeneVorschlaege() {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(stoffVorschlag)
    .where(and(eq(stoffVorschlag.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${stoffVorschlag.vonId} and u.demo_welt is not null)`));
  return z?.n ?? 0;
}

export async function vorschlagAnlegen(nutzer: AktuellerNutzer, d: { themaId: string; seiteId?: number | null; text: string; bloecke?: Block[] | null }) {
  const [v] = await db
    .insert(stoffVorschlag)
    .values({ themaId: d.themaId, seiteId: d.seiteId ?? null, vonId: nutzer.id, text: d.text.trim().slice(0, 4000), bloecke: d.bloecke ?? null })
    .returning({ id: stoffVorschlag.id });
  return v.id;
}

export async function vorschlaegeLesen(status: "offen" | "erledigt") {
  const z = await db
    .select({
      v: stoffVorschlag,
      von: sql<string | null>`coalesce(nullif(trim(coalesce(${user.vorname}, '') || ' ' || coalesce(${user.nachname}, '')), ''), ${user.username})`,
    })
    .from(stoffVorschlag)
    .leftJoin(user, eq(user.id, stoffVorschlag.vonId))
    .where(status === "offen" ? eq(stoffVorschlag.status, "offen") : sql`${stoffVorschlag.status} <> 'offen'`)
    .orderBy(desc(stoffVorschlag.erstelltAm))
    .limit(status === "offen" ? 200 : 30);
  return z.map(({ v, von }) => {
    const b = v.bloecke ? bloeckeSchema.safeParse(v.bloecke) : null;
    return { ...v, von: von ?? "(gelöscht)", bloecke: b?.success ? b.data : null };
  });
}

export async function vorschlagLesen(id: number) {
  const [v] = await db.select().from(stoffVorschlag).where(eq(stoffVorschlag.id, id));
  return v ?? null;
}

/** Freigeben: neue Fassung übernehmen (die alte bleibt unter „Frühere Fassungen“) */
export async function vorschlagAnnehmen(admin: AktuellerNutzer, id: number, antwort: string) {
  const v = await vorschlagLesen(id);
  if (!v || v.status !== "offen") return { ok: false as const, text: "Diesen Vorschlag gibt es nicht mehr." };
  if (v.seiteId && v.bloecke) {
    const seite = await seiteLesen(v.seiteId);
    const b = bloeckeSchema.safeParse(v.bloecke);
    if (seite && b.success) {
      await seiteSpeichern(admin, seite.id, { titel: seite.titel, beschreibung: seite.beschreibung, ordner: seite.ordner, sichtbar: seite.sichtbar, bloecke: b.data }, "Vorschlag einer Lehrkraft");
    }
  }
  await db.update(stoffVorschlag).set({ status: "angenommen", antwort: antwort.trim().slice(0, 2000), erledigtAm: new Date() }).where(eq(stoffVorschlag.id, id));
  return { ok: true as const, vonId: v.vonId, themaId: v.themaId };
}

export async function vorschlagAblehnen(id: number, antwort: string) {
  const v = await vorschlagLesen(id);
  if (!v || v.status !== "offen") return { ok: false as const, text: "Diesen Vorschlag gibt es nicht mehr." };
  await db.update(stoffVorschlag).set({ status: "abgelehnt", antwort: antwort.trim().slice(0, 2000), erledigtAm: new Date() }).where(eq(stoffVorschlag.id, id));
  return { ok: true as const, vonId: v.vonId, themaId: v.themaId };
}
