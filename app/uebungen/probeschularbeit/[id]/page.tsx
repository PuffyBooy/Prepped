import "../../etappe14.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormelsammlungKnopf from "@/components/FormelsammlungKnopf";
import { idAusText } from "@/lib/eingaben";
import { istMathe } from "@/lib/formelsammlung";
import { funktionAn } from "@/lib/funktion-pflicht";
import { fachNamen } from "@/lib/inhalte";
import { schluesselOderStandard } from "@/lib/notenschluessel";
import { probeLesen, vorigeProbe } from "@/lib/probeschularbeit";
import { nutzerPflicht } from "@/lib/session";
import ProbeAnsicht from "./ProbeAnsicht";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";

export const metadata: Metadata = { title: "Probeschularbeit" };

type Props = { params: Promise<{ id: string }> };

export default async function ProbeSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const id = idAusText((await params).id);
  if (!id || ich.ansichtVon) notFound();
  const p = await probeLesen(ich.id, id);
  if (!p) notFound();
  const [namen, vorige, rechnerAn] = await Promise.all([fachNamen(), p.probe.status === "abgegeben" ? vorigeProbe(ich.id, p.probe.fach, p.probe.id) : null, funktionAn("notenrechner")]);
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <Link href="/uebungen/probeschularbeit" className="knopf geist klein">
          ← Probeschularbeiten
        </Link>
        {istMathe(p.probe.fach) && <FormelsammlungKnopf />}
      </div>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">
          {namen.get(p.probe.fach) ?? p.probe.fach} · Probeschularbeit · {p.probe.minuten} min
        </p>
        <h1 style={{ fontSize: "clamp(28px, 5vw, 40px)" }}>{p.set.titel.replace(/^Probeschularbeit: /, "")}</h1>
        <p className="leise klein" style={{ margin: 0 }}>
          Von der KI aus deinem Stoff zusammengestellt – kann Fehler enthalten. Wenn dir etwas komisch vorkommt, frag den Tutor oder deine Lehrkraft.
        </p>
      </header>
      <ProbeAnsicht
        probe={{
          id: p.probe.id,
          status: p.probe.status,
          fach: p.probe.fach,
          minuten: p.probe.minuten,
          gestartetAm: p.probe.gestartetAm?.toISOString() ?? null,
          maxPunkte: p.probe.maxPunkte,
          punkte: p.probe.punkte,
          note: p.probe.note,
          schluessel: schluesselOderStandard(p.probe.schluessel),
          pruefungRef: p.probe.pruefungRef,
        }}
        set={{ id: p.set.id, status: p.set.status, fehler: p.set.fehler, bloecke: p.set.bloecke }}
        aufgaben={p.aufgaben}
        ergebnis={p.ergebnis}
        vorige={vorige && vorige.punkte !== null ? { punkte: vorige.punkte, maxPunkte: vorige.maxPunkte, note: vorige.note } : null}
        rechnerAn={rechnerAn}
      />
      {/* Tutor erst beim Ergebnis – nie, solange die Probeschularbeit läuft oder gebaut wird */}
      {p.probe.status === "abgegeben" && (
        <TutorSeitenchat nutzer={ich} {...seitenchatKontext(namen.get(p.probe.fach) ? { slug: p.probe.fach, name: namen.get(p.probe.fach)! } : null)} />
      )}
    </main>
  );
}
