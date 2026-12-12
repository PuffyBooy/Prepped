import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { mitschrift, schulAnfrage, wunsch } from "@/lib/db/schema";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { feedbackNeuAnzahl } from "@/lib/feedback";
import { meldungenOffenAnzahl } from "@/lib/meldungen";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

const n = sql<number>`count(*)::int`;

/** Admin → Postfach: was hereinkommt – Anfragen von Schulen, Vorschläge von Lehrkräften, Mitschriften, Wünsche, Feedback, Meldungen. */
export default async function PostfachAdmin() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [[anfragen], vorschlaege, [mitschriften], [wuensche], feedback, meldungen] = await Promise.all([
    db.select({ n }).from(schulAnfrage).where(eq(schulAnfrage.status, "neu")),
    offeneVorschlaege(),
    db.select({ n }).from(mitschrift).where(eq(mitschrift.status, "neu")),
    db
      .select({ n })
      .from(wunsch)
      .where(and(eq(wunsch.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${wunsch.userId} and u.demo_welt is not null)`)),
    feedbackNeuAnzahl(),
    meldungenOffenAnzahl(),
  ]);
  const karten = [
    { href: "/admin/anfragen", ...t.anfragen, zahl: anfragen.n },
    { href: "/admin/vorschlaege", ...t.vorschlaege, zahl: vorschlaege },
    { href: "/admin/mitschriften", ...t.mitschriften, zahl: mitschriften.n },
    { href: "/admin/wuensche", ...t.wuensche, zahl: wuensche.n },
    { href: "/admin/feedback", ...t.feedback, zahl: feedback },
    { href: "/admin/meldungen", ...t.meldungen, zahl: meldungen },
  ];
  return (
    <div className="admin-kacheln">
      {karten.map((k) => (
        <Link key={k.href} href={k.href} className={`admin-postfach-karte${k.zahl > 0 ? " neu" : ""}`}>
          <b>{k.zahl}</b>
          <span className="titel">{k.titel}</span>
          <span className="leise klein">{k.text}</span>
        </Link>
      ))}
    </div>
  );
}
