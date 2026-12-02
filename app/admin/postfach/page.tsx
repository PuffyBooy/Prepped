import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { mitschrift, schulAnfrage, wunsch } from "@/lib/db/schema";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { feedbackNeuAnzahl } from "@/lib/feedback";
import { meldungenOffenAnzahl } from "@/lib/meldungen";
import { adminPflicht } from "@/lib/session";

export const metadata = { title: "Postfach" };

const n = sql<number>`count(*)::int`;

/** Admin → Postfach: was hereinkommt – Anfragen von Schulen, Vorschläge von Lehrkräften, Mitschriften, Wünsche, Feedback, Meldungen. */
export default async function PostfachAdmin() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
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
    { href: "/admin/anfragen", titel: "Anfragen von Schulen", zahl: anfragen.n, text: "über das Formular auf der Startseite" },
    { href: "/admin/vorschlaege", titel: "Vorschläge", zahl: vorschlaege, text: "Lehrkräfte wollen allgemeinen Stoff ändern" },
    { href: "/admin/mitschriften", titel: "Mitschriften", zahl: mitschriften.n, text: "von Schülern hochgeladen" },
    { href: "/admin/wuensche", titel: "Wünsche", zahl: wuensche.n, text: "Stoff, der fehlt" },
    { href: "/admin/feedback", titel: "Feedback", zahl: feedback, text: "über den Feedback-Knopf" },
    { href: "/admin/meldungen", titel: "Meldungen", zahl: meldungen, text: "„Fehler melden“ auf Lernseiten" },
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
