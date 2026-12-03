import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { faecherLesen } from "@/lib/inhalte";
import { eigenePruefungLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import { EigenePruefungFormular } from "../EigenePruefung";

export const metadata: Metadata = { title: "Prüfung eintragen" };

/** Eigene Prüfung eintragen (oder mit ?id= ändern) – nur Schüler:innen, sichtbar nur für sie selbst */
export default async function EintragenSeite({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const ich = await nutzerPflicht();
  if (ich.rolle !== "mitglied" || ich.demo) redirect("/pruefungen");
  const idRoh = (await searchParams).id;
  const id = idRoh ? Number.parseInt(idRoh, 10) : null;
  const start = id && Number.isSafeInteger(id) && id > 0 && !ich.ansichtVon ? await eigenePruefungLesen(ich.id, id) : null;
  if (idRoh && !start) notFound();
  const faecher = (await faecherLesen(await inhaltOptionen(ich)))
    .map((f) => ({ slug: f.slug, name: f.name, themen: f.themen.filter((t) => t.sichtbar && !t.nachschlagen).map((t) => ({ slug: t.slug, titel: t.titel })) }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href={start ? `/pruefungen/${start.id}` : "/pruefungen"} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Zurück
        </Link>
        <h1>
          <span className="mark">{start ? "Prüfung ändern" : "Prüfung eintragen"}</span>
        </h1>
        <p className="lead">Dann zählt Heute runter und der Tutor weiß, was drankommt.</p>
      </header>
      <EigenePruefungFormular
        faecher={faecher}
        start={start ? { id: start.id, fach: start.fach, art: start.art, titel: start.titel, datum: start.datum, notiz: start.notiz, themen: start.themen } : null}
      />
    </main>
  );
}
