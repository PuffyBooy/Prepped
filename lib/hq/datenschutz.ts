import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { protokollieren } from "@/lib/protokoll";
import type { Datenschutz } from "./vertrag";

/**
 * Datenschutz-Vorgänge für das HQ (GET /datenschutz-anfragen). Prepped hat keine Warteschlange dafür: Datenexport
 * („Meine Daten herunterladen“, app/api/konto/daten) und Konto-Löschung (Mein Konto) laufen sofort und selbst. Beides
 * hinterlässt einen Eintrag im Prepped-Protokoll (Bereich „Konten“, feste Form, nur Art, Konto-Nummer und „unter 14“, nie Inhalte).
 * Das HQ liest sie als bereits erledigte Vorgänge; die Frist (Eingang + 30 Tage) rechnet das HQ selbst. Aufbewahrung =
 * Protokoll-Aufbewahrung (365 Tage). Berichtigung und Auskunft per Mail an das Team stehen hier NICHT (kein Speicher dafür).
 */

const KOPF = "Datenschutz-Vorgang";
export type DsArt = "export" | "loeschung";

/** Konto-Daten vor einer Löschung holen (danach gibt es die Zeile nicht mehr) */
export async function dsKonto(userId: string) {
  const [k] = await db.select({ nummer: user.nummer, rolle: user.role, mind14: user.mind14 }).from(user).where(eq(user.id, userId));
  return k ?? null;
}

/** Vorgang im Protokoll vermerken (wirft nie, wie protokollieren) */
export async function dsVermerken(art: DsArt, userId: string, k: Awaited<ReturnType<typeof dsKonto>>) {
  if (!k || k.rolle === "admin") return; // Plattform-Admins sind für das HQ unsichtbar (wie in der Konten-Liste)
  // unter 14: wie im HQ-Vertrag (Schüler:innen ohne bestätigtes „mindestens 14“; Lehrkräfte sind nie unter 14)
  const u14 = k.rolle === "mitglied" && k.mind14 !== true;
  await protokollieren("info", "konten", `${KOPF} · ${art} · Konto #${k.nummer} · unter14=${u14 ? "ja" : "nein"} · erledigt`, null, { zielId: userId });
}

const MUSTER = /^Datenschutz-Vorgang · (export|loeschung) · Konto #(\d{1,12}) · unter14=(ja|nein) · erledigt$/;

export async function datenschutzAnfragen(): Promise<Datenschutz> {
  const r = await db.execute<{ id: number; zeit: Date; text: string; ziel_id: string | null; konto_da: string | null }>(sql`
    select p.id, p.zeit, p.text, p.ziel_id, u.id as konto_da
    from protokoll p left join "user" u on u.id = p.ziel_id
    where p.bereich = 'konten' and p.text like ${`${KOPF} · %`}
    order by p.zeit desc limit 200`);
  const anfragen: Datenschutz["anfragen"] = [];
  for (const z of r.rows) {
    const m = MUSTER.exec(z.text);
    if (!m) continue;
    const zeit = new Date(z.zeit).toISOString();
    anfragen.push({
      id: `p${z.id}`,
      art: m[1] as DsArt,
      eingang: zeit,
      status: "erledigt",
      erledigtAm: zeit,
      // nach einer Löschung gibt es das Konto nicht mehr: nur die Nummer bleibt
      kontoId: z.konto_da,
      kontoNummer: `#${m[2]}`,
      identitaetGeprueft: true,
      unter14: m[3] === "ja",
    });
  }
  return { anfragen };
}
