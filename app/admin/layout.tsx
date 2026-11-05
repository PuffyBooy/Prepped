import type { Metadata } from "next";
import AdminNavigation from "./AdminNavigation";
import { adminPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

/** Rahmen für alle Admin-Seiten. Nur der Admin kommt hier rein. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await adminPflicht();
  return (
    <main className="seite" style={{ maxWidth: 1100 }}>
      <header className="stapel" style={{ gap: 10 }}>
        <span className="tag">Nur für dich</span>
        <h1>Admin-Bereich</h1>
        <AdminNavigation />
      </header>
      {children}
    </main>
  );
}
