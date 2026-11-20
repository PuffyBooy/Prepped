import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { idAusText } from "@/lib/eingaben";
import { nutzerPflicht } from "@/lib/session";
import { setLesen, versucheLesen } from "@/lib/uebungen";
import { datumMitZeit } from "@/lib/zeit";
import SetAnsicht from "./SetAnsicht";

export const metadata: Metadata = { title: "Übungsset" };

type Props = { params: Promise<{ id: string }> };

export default async function SetSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const id = idAusText((await params).id);
  if (!id || ich.ansichtVon) notFound();
  const set = await setLesen(ich.id, id);
  if (!set) notFound();
  const versuche = await versucheLesen(ich.id, id);
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <Link href="/uebungen" className="knopf geist klein" style={{ justifySelf: "start" }}>
        ← Üben
      </Link>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>{set.titel}</h1>
        <p className="leise klein" style={{ margin: 0 }}>
          Von der KI aus deinem Stoff gebaut – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
        </p>
      </header>
      <SetAnsicht
        set={{ id: set.id, status: set.status, fehler: set.fehler, bloecke: set.bloecke, anzahl: set.anzahl, fokus: set.fokus }}
        versuche={versuche.map((v) => ({ id: v.id, richtig: v.richtig, gesamt: v.gesamt, note: v.note, wann: datumMitZeit(v.erstelltAm) }))}
      />
    </main>
  );
}
