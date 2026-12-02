import Link from "next/link";
import { ABGESCHALTET_TEXT, funktionAn } from "@/lib/funktion-pflicht";
import type { SchalterSchluessel } from "@/lib/schalter";

/** Freundliche Seite, wenn eine Funktion gerade abgeschaltet ist (Feature-Schalter, lib/schalter.ts) */
export default function Abgeschaltet() {
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <section className="panel stapel" data-abgeschaltet>
        <h1 style={{ fontSize: 26 }}>Gerade abgeschaltet</h1>
        <p>{ABGESCHALTET_TEXT}</p>
        <div className="reihe">
          <Link href="/" className="knopf geist">
            Zur Startseite
          </Link>
        </div>
      </section>
    </main>
  );
}

/** Für layout.tsx: zeigt die Seiten darunter nur, wenn der Schalter an ist – sonst „Gerade abgeschaltet“ */
export async function NurWennAn({ schalter, children }: { schalter: SchalterSchluessel; children: React.ReactNode }) {
  return (await funktionAn(schalter)) ? children : <Abgeschaltet />;
}
