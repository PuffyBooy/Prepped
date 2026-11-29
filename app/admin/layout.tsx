import type { Metadata } from "next";
import { Suspense } from "react";
import { and, asc, eq, gte, isNull, sql } from "drizzle-orm";
import { AdminKopf, AdminNavigation } from "./AdminNavigation";
import NeuMenue from "./NeuMenue";
import { db } from "@/lib/db";
import { klasse, kurs, mitschrift, pruefung, schulAnfrage, user, wunsch } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { lehrkraefteLesen } from "@/lib/kurse";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { adminPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { workerZustand } from "@/lib/job-einstellungen";
import Link from "next/link";

export const metadata: Metadata = { title: "Admin" };

const n = sql<number>`count(*)::int`;
const anzahl = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/**
 * Rahmen für alle Admin-Seiten: links Fächer · Klassen · Kurse · Personen · Prüfungen · Postfach (unten Einstellungen),
 * oben Brotkrume, Überschrift, „+ Neu“ und die Tabs des Bereichs. Nur der Admin kommt hier rein.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await adminPflicht();
  const [anfragen, mitschriften, wuensche, vorschlaege, faecher, klassen, kurse, personen, pruefungen, lehrkraefte, worker] = await Promise.all([
    anzahl(db.select({ n }).from(schulAnfrage).where(eq(schulAnfrage.status, "neu"))),
    anzahl(db.select({ n }).from(mitschrift).where(eq(mitschrift.status, "neu"))),
    anzahl(
      db
        .select({ n })
        .from(wunsch)
        .where(and(eq(wunsch.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${wunsch.userId} and u.demo_welt is not null)`)),
    ),
    offeneVorschlaege(),
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    db.select({ id: klasse.id, name: klasse.name }).from(klasse).where(isNull(klasse.demoWelt)).orderBy(asc(klasse.name)),
    anzahl(db.select({ n }).from(kurs).where(isNull(kurs.demoWelt))),
    anzahl(db.select({ n }).from(user).where(isNull(user.demoWelt))),
    anzahl(db.select({ n }).from(pruefung).where(and(gte(pruefung.datum, heuteInWien()), sql`not exists (select 1 from kurs k where k.id = ${pruefung.kursId} and k.demo_welt is not null)`))),
    lehrkraefteLesen(),
    // Seite mit eigenem Worker: meldet er sich nicht, deutlich oben auf jeder Admin-Seite
    workerZustand().catch(() => null),
  ]);
  const zaehler = { anfragen, mitschriften, wuensche, vorschlaege, postfach: anfragen + mitschriften + wuensche + vorschlaege };
  const neu = (
    <Suspense>
      <NeuMenue
        daten={{
          faecher: faecher.map((f) => ({ slug: f.slug, name: f.name })),
          klassen: klassen.sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true })),
          lehrkraefte: lehrkraefte.filter((l) => l.rolle === "lehrkraft" || l.rolle === "admin").map((l) => ({ id: l.id, name: l.name })),
        }}
      />
    </Suspense>
  );
  return (
    <main className="seite admin-rahmen">
      <AdminNavigation zaehler={zaehler} anzahl={{ Fächer: faecher.length, Klassen: klassen.length, Kurse: kurse, Personen: personen, Prüfungen: pruefungen }} />
      <div className="admin-inhalt stapel">
        <AdminKopf zaehler={zaehler} neu={neu} />
        {worker?.still && (
          <p className="meldung fehler" role="alert" id="worker-still">
            ⚠ Hintergrund-Arbeit steht: {worker.text} Transkripte, PDFs, KI-Seitenbau und der Zeitplan bleiben liegen.{" "}
            <Link href="/admin/jobs">Zum Hintergrund</Link>
          </p>
        )}
        {children}
      </div>
    </main>
  );
}
