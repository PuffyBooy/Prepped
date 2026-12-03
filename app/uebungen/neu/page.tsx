import type { Metadata } from "next";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { ANZAHLEN, SCHWIERIGKEITEN, SET_ARTEN } from "@/lib/uebungen";
import { inhaltOptionen } from "@/lib/zugang";
import NeuFormular from "./NeuFormular";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import LeerZustand from "@/components/LeerZustand";

export const metadata: Metadata = { title: "Neues Übungsset" };

type Props = { searchParams: Promise<{ fach?: string; thema?: string; pruefung?: string }> };

/** Übungsset zusammenstellen: Fach, Themen, Arten, Schwierigkeit, Anzahl – optional für eine Prüfung. */
export default async function NeuSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const optionen = await inhaltOptionen(ich);
  const [faecher, pruefungen, budget, plus] = await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen), budgetStand(ich), plusAnzeige(ich)]);
  const q = await searchParams;
  const kommend = aufteilen(pruefungen).kommend.filter((p) => p.themen.length > 0 && faecher.some((f) => f.slug === p.fach));
  const gesperrt = ich.demo ? "In der Demo geht das nicht – an eurer Schule schon." : !budget.aktiv ? budget.grund : null;

  return (
    <main className="seite" style={{ maxWidth: 760 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">Üben</Link> <span aria-hidden>/</span> Neues Übungsset
        </p>
        <h1>
          Neues <span className="mark">Übungsset</span> {plus.plus.ki_uebungen && <PlusAbzeichen titel={plus.titel} />}
        </h1>
        <p className="lead">Die KI baut dir Übungen aus genau dem Stoff, den du gerade lernst.</p>
      </header>
      {gesperrt ? (
        <p className="panel meldung fehler">{gesperrt}</p>
      ) : faecher.every((f) => f.themen.length === 0) ? (
        <LeerZustand
          ikon="stoff"
          lime
          titel="Lad zuerst Stoff hoch"
          text="Die KI baut Übungen aus deinen Mitschriften oder dem Stoff deiner Klasse. Ein Foto vom Heft reicht schon."
          knopf={{ href: "/mitschriften", text: "Mitschrift hochladen", ikon: "hochladen" }}
          neben={{ href: "/faecher", text: "Fächer ansehen" }}
        />
      ) : (
        <PlusSperre funktion="ki_uebungen" erlaubt={plus.frei.ki_uebungen} titel={plus.titel}>
        <NeuFormular
          faecher={faecher.map((f) => ({ slug: f.slug, name: f.name, themen: f.themen.map((t) => ({ id: t.id, titel: t.titel })) }))}
          pruefungen={kommend.map((p) => ({ id: p.dbId, titel: p.titel, fach: p.fach, fachName: p.fachName, datum: p.datum, themen: p.themen.map((t) => t.id) }))}
          arten={SET_ARTEN}
          schwierigkeiten={Object.entries(SCHWIERIGKEITEN).map(([wert, name]) => ({ wert, name }))}
          anzahlen={[...ANZAHLEN]}
          start={{ fach: q.fach ?? null, thema: q.thema ?? null, pruefung: Number(q.pruefung) || null }}
        />
        </PlusSperre>
      )}
    </main>
  );
}
