/**
 * Aktives Feedback (lib/umfragen.ts): POST /api/umfrage mit JSON
 *   { aktion: "fragen", stelle, bezug? }                 → { zeigen, freitext? }  (merkt sich „gezeigt“)
 *   { aktion: "weg", stelle }                            → { ok }                 (Karte weggeklickt)
 *   { aktion: "antworten", stelle, wert, gruende?, text?, bezug?, fach?, seite?, breite? } → { ok }
 *   { aktion: "info", stelle }                           → { an, freitext }       (Tutor-Daumen: ob sie da sind)
 * Nur angemeldet, nicht in der Demo, nicht beim „Ansehen als“. Bremse pro Person (lib/versuchsbremse.ts umfrage).
 */
import { geraetAus } from "@/lib/feedback";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { nutzerLesen } from "@/lib/session";
import { istUmfrageStelle } from "@/lib/umfragen-stellen";
import { stelleAn, umfrageAntworten, umfrageFragen, umfrageWeg } from "@/lib/umfragen";
import { bremse, zuVieleAnfragen } from "@/lib/versuchsbremse";

const antwort = (status: number, daten: object) => Response.json(daten, { status });

export async function POST(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, { ok: false });
  if (ich.demo || ich.ansichtVon) return antwort(200, { ok: false, zeigen: false, an: false });
  const d = (await anfrage.json().catch(() => null)) as Record<string, unknown> | null;
  if (!d || !istUmfrageStelle(d.stelle)) return antwort(400, { ok: false });
  const warten = bremse("umfrage", ich.id);
  if (warten) return zuVieleAnfragen(warten);
  const stelle = d.stelle;

  switch (d.aktion) {
    case "fragen":
      return antwort(200, await umfrageFragen(ich, stelle, { bezug: typeof d.bezug === "string" ? d.bezug : "" }));
    case "info": {
      const an = await stelleAn(ich, stelle);
      if (!an) return antwort(200, { an: false, freitext: false });
      const [u] = await db.select({ mind14: user.mind14 }).from(user).where(eq(user.id, ich.id));
      return antwort(200, { an: true, freitext: ich.rolle !== "mitglied" || u?.mind14 === true });
    }
    case "weg":
      if (!(await stelleAn(ich, stelle))) return antwort(200, { ok: false });
      await umfrageWeg(ich, stelle);
      return antwort(200, { ok: true });
    case "antworten": {
      const breite = Number(d.breite);
      const r = await umfrageAntworten(ich, {
        stelle,
        wert: Number(d.wert),
        gruende: Array.isArray(d.gruende) ? d.gruende.map(String).slice(0, 10) : [],
        text: typeof d.text === "string" ? d.text : "",
        bezug: typeof d.bezug === "string" ? d.bezug : "",
        fach: typeof d.fach === "string" ? d.fach : "",
        seite: typeof d.seite === "string" ? d.seite : "",
        geraet: geraetAus(anfrage.headers.get("user-agent") ?? "", Number.isFinite(breite) ? breite : null),
      });
      return antwort(r.ok ? 200 : 400, { ok: r.ok });
    }
    default:
      return antwort(400, { ok: false });
  }
}
