import "../../etappe14.css";
import "../probe-matura.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormelsammlungKnopf from "@/components/FormelsammlungKnopf";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";
import { idAusText } from "@/lib/eingaben";
import { istMathe } from "@/lib/formelsammlung";
import { fachNamen } from "@/lib/inhalte";
import { KI_ATTR, kiMeta } from "@/lib/ki-kennzeichnung";
import { maturaFach } from "@/lib/matura";
import { pmLesen, pmMax } from "@/lib/probe-matura";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import MaturaAnsicht from "./MaturaAnsicht";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel, ...kiMeta(true) };
}

type Props = { params: Promise<{ id: string }> };

export default async function ProbeMaturaSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const id = idAusText((await params).id);
  if (!id || ich.ansichtVon) notFound();
  const p = await pmLesen(ich.id, id);
  if (!p) notFound();
  const f = maturaFach(p.wahl.fach);
  const namen = await fachNamen();
  return (
    <main className="seite" style={{ maxWidth: 860 }} {...KI_ATTR}>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <Link href="/uebungen/probe-matura" className="knopf geist klein">
          {t.zurueck}
        </Link>
        {istMathe(p.probe.fach) && <FormelsammlungKnopf />}
      </div>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">{t.kicker(f?.name ?? p.wahl.fach, p.probe.minuten)}</p>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 38px)" }}>{p.set.titel.replace(/^Probe-Matura: /, "")}</h1>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.kiHinweis}
        </p>
      </header>
      <MaturaAnsicht
        probe={{
          id: p.probe.id,
          status: p.probe.status,
          fach: p.probe.fach,
          minuten: p.probe.minuten,
          gestartetAm: p.probe.gestartetAm?.toISOString() ?? null,
          punkte: p.probe.punkte,
          maxPunkte: p.probe.maxPunkte,
          note: p.probe.note,
        }}
        set={{ id: p.set.id, status: p.set.status, fehler: p.set.fehler, bloecke: p.set.bloecke }}
        aufgaben={p.aufgaben}
        teile={p.b.teile.map((x) => ({ id: x.id, name: x.name, punkte: x.punkte }))}
        schluessel={{ grenzen: [...p.b.grenzen], max: pmMax(p.b), offiziell: p.b.offiziell, quelle: p.b.quelle, stand: p.b.stand }}
        zwischen={p.zwischen}
        ergebnis={p.ergebnis}
      />
      {/* Tutor erst beim Ergebnis – nie, solange die Probe-Matura läuft */}
      {p.probe.status === "abgegeben" && <TutorSeitenchat nutzer={ich} {...seitenchatKontext(namen.get(p.probe.fach) ? { slug: p.probe.fach, name: namen.get(p.probe.fach)! } : null)} />}
    </main>
  );
}
