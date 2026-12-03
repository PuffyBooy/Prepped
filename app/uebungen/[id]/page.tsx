import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { idAusText } from "@/lib/eingaben";
import { nutzerPflicht } from "@/lib/session";
import { setLesen, versucheLesen } from "@/lib/uebungen";
import { datumMitZeit } from "@/lib/zeit";
import SetAnsicht from "./SetAnsicht";
import FormelsammlungKnopf from "@/components/FormelsammlungKnopf";
import { istMathe } from "@/lib/formelsammlung";
import { maturaAusFokus, maturaFach } from "@/lib/matura";
import { PROBE_FOKUS, probeZuSet } from "@/lib/probeschularbeit";

export const metadata: Metadata = { title: "Übungsset" };

type Props = { params: Promise<{ id: string }> };

export default async function SetSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const id = idAusText((await params).id);
  if (!id || ich.ansichtVon) notFound();
  const set = await setLesen(ich.id, id);
  if (!set) notFound();
  // Etappe 14: eine Probeschularbeit hat ihre eigene Seite (Uhr, Punkte, Note)
  if (set.fokus === PROBE_FOKUS) {
    const probe = await probeZuSet(ich.id, id);
    if (probe) redirect(`/uebungen/probeschularbeit/${probe}`);
  }
  const versuche = await versucheLesen(ich.id, id);
  const matura = maturaAusFokus(set.fokus);
  const mathe = istMathe(set.fach) || istMathe(matura ? maturaFach(matura.fach)?.fach : null);
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <Link href="/uebungen" className="knopf geist klein">
          ← Üben
        </Link>
        {mathe && <FormelsammlungKnopf />}
      </div>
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
