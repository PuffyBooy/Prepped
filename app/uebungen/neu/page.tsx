import type { Metadata } from "next";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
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
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { artName, schwierigkeitName, TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].neu.titel };
}

type Props = { searchParams: Promise<{ fach?: string; thema?: string; pruefung?: string; schwierigkeit?: string }> };

/** Übungsset zusammenstellen: Fach, Themen, Arten, Schwierigkeit, Anzahl – optional für eine Prüfung. */
export default async function NeuSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].neu;
  const optionen = await inhaltOptionen(ich);
  const [faecher, pruefungen, budget, plus] = await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen), budgetStand(ich), plusAnzeige(ich)]);
  const q = await searchParams;
  const informatik = new Set(
    (await Promise.all(faecher.map(async (f) => ((await fachTypLesen(f)).typ === "informatik" ? f.slug : null)))).filter((s): s is string => s !== null),
  );
  const kommend = aufteilen(pruefungen).kommend.filter((p) => p.themen.length > 0 && faecher.some((f) => f.slug === p.fach));
  const gesperrt = ich.demo ? t.demo : !budget.aktiv ? meldung(budget.grund, sprache) : null;

  return (
    <main className="seite" style={{ maxWidth: 760 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.brot}
        </p>
        <h1>
          {t.h1}<span className="mark">{t.h1Mark}</span> {plus.plus.ki_uebungen && <PlusAbzeichen titel={plus.titel} />}
        </h1>
        <p className="lead">{t.lead}</p>
      </header>
      {gesperrt ? (
        <p className="panel meldung fehler">{gesperrt}</p>
      ) : faecher.every((f) => f.themen.length === 0) ? (
        <LeerZustand
          ikon="stoff"
          lime
          titel={t.leerTitel}
          text={t.leerText}
          knopf={{ href: "/mitschriften", text: t.hochladen, ikon: "hochladen" }}
          neben={{ href: "/faecher", text: t.faecherAnsehen }}
        />
      ) : (
        <PlusSperre funktion="ki_uebungen" erlaubt={plus.frei.ki_uebungen} titel={plus.titel}>
        <NeuFormular
          faecher={faecher.map((f) => ({ slug: f.slug, name: f.name, informatik: informatik.has(f.slug), themen: f.themen.map((t) => ({ id: t.id, titel: t.titel })) }))}
          pruefungen={kommend.map((p) => ({ id: p.dbId, titel: p.titel, fach: p.fach, fachName: p.fachName, datum: p.datum, themen: p.themen.map((t) => t.id) }))}
          arten={SET_ARTEN.map((a) => ({ typ: a.typ, name: artName(a.typ, a.name, sprache) }))}
          schwierigkeiten={Object.entries(SCHWIERIGKEITEN).map(([wert, name]) => ({ wert, name: schwierigkeitName(wert, name, sprache) }))}
          anzahlen={[...ANZAHLEN]}
          start={{ fach: q.fach ?? null, thema: q.thema ?? null, pruefung: Number(q.pruefung) || null, schwierigkeit: q.schwierigkeit && Object.hasOwn(SCHWIERIGKEITEN, q.schwierigkeit) ? q.schwierigkeit : null }}
        />
        </PlusSperre>
      )}
    </main>
  );
}
