import type { Metadata } from "next";
import Link from "next/link";
import { KursAnlegen } from "../KursTeile";
import { fachNamen } from "@/lib/inhalte";
import { alleKlassen, lehrkraefteLesen } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].kursNeu.meta };
}

type Props = { searchParams: Promise<{ klasse?: string }> };

export default async function KursNeuSeite({ searchParams }: Props) {
  const ich = await lehrkraftPflicht();
  const t = TEXTE[await spracheAktuell()];
  const vorauswahl = Number.parseInt((await searchParams).klasse ?? "", 10) || undefined;
  const [namen, klassen, lehrkraefte] = await Promise.all([fachNamen(), alleKlassen(ich), ich.rolle === "admin" ? lehrkraefteLesen() : Promise.resolve(null)]);
  const faecher = [...namen.entries()].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "de"));
  return (
    <main className="seite" style={{ maxWidth: 760 }}>
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueckUnterricht}
        </Link>
        <h1>{t.kursNeu.titel}</h1>
      </header>
      <KursAnlegen
        faecher={faecher}
        klassen={klassen.map((k) => ({ id: k.id, name: k.name }))}
        vorauswahl={vorauswahl}
        lehrkraefte={lehrkraefte?.filter((l) => l.id !== ich.id).map((l) => ({ id: l.id, name: l.name }))}
      />
    </main>
  );
}
