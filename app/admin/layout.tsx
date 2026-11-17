import type { Metadata } from "next";
import { and, eq, sql } from "drizzle-orm";
import { AdminKopf, AdminNavigation } from "./AdminNavigation";
import { db } from "@/lib/db";
import { mitschrift, schulAnfrage, wunsch } from "@/lib/db/schema";
import { offeneVorschlaege } from "@/lib/vorschlaege";
import { adminPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

const n = sql<number>`count(*)::int`;
const anzahl = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/** Rahmen für alle Admin-Seiten: Seitenleiste mit vier Gruppen links, Inhalt rechts. Nur der Admin kommt hier rein. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await adminPflicht();
  const [anfragen, mitschriften, wuensche, vorschlaege] = await Promise.all([
    anzahl(db.select({ n }).from(schulAnfrage).where(eq(schulAnfrage.status, "neu"))),
    anzahl(db.select({ n }).from(mitschrift).where(eq(mitschrift.status, "neu"))),
    anzahl(
      db
        .select({ n })
        .from(wunsch)
        .where(and(eq(wunsch.status, "offen"), sql`not exists (select 1 from "user" u where u.id = ${wunsch.userId} and u.demo_welt is not null)`)),
    ),
    offeneVorschlaege(),
  ]);
  return (
    <main className="seite admin-rahmen">
      <AdminNavigation zaehler={{ anfragen, mitschriften, wuensche, vorschlaege }} />
      <div className="admin-inhalt stapel">
        <AdminKopf />
        {children}
      </div>
    </main>
  );
}
