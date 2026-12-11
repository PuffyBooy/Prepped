import Link from "next/link";
import { ABGESCHALTET_TEXT, funktionAn } from "@/lib/funktion-pflicht";
import type { SchalterSchluessel } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { TEXTE } from "@/components/anmelden-texte";

/** Freundliche Seite, wenn eine Funktion gerade abgeschaltet ist (Feature-Schalter, lib/schalter.ts) */
export default async function Abgeschaltet() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].abgeschaltet;
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <section className="panel stapel" data-abgeschaltet>
        <h1 style={{ fontSize: 26 }}>{t.titel}</h1>
        <p>{meldung(ABGESCHALTET_TEXT, sprache)}</p>
        <div className="reihe">
          <Link href="/" className="knopf geist">
            {t.startseite}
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
