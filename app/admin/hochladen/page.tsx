import { stufeName } from "@/lib/stufen";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { MATERIAL_ACCEPT, maxDateiMb } from "@/lib/material";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { adminPflicht } from "@/lib/session";
import { stoffBauListe } from "@/lib/stoff-bau";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import { BauEntscheiden, HochladenFormular, NeuLaden } from "./HochladenTeile";

export const metadata = { title: "Stoff hochladen" };

const STATUS: Record<string, string> = {
  plant: "Die KI liest das Material …",
  baut: "Seiten werden gebaut …",
  fertig: "Fertig – bitte ansehen",
  uebernommen: "Übernommen",
  verworfen: "Verworfen",
  fehler: "Fehler",
};

/**
 * Admin → Stoff → Hochladen: Fotos/PDFs hochladen, „Mach daraus Stoff“. Die KI ordnet das Material in Themen, baut passende Seiten
 * (Zusammenfassung, Übungen, Lernkarten, Probetest) als Entwurf; erst „Übernehmen“ macht sie für die Stufe sichtbar.
 */
export default async function HochladenSeite({ searchParams }: { searchParams: Promise<{ fach?: string }> }) {
  const { fach: startFach } = await searchParams;
  const ich = await adminPflicht();
  const [faecher, pruefungen, liste, ki, kurse] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    pruefungenLesen({ auchUnsichtbare: true }),
    stoffBauListe(ich.id),
    tutorEinstellungenLesen(),
    kurseDerLehrkraft(ich),
  ]);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const kommend = aufteilen(pruefungen).kommend;
  const laeuft = liste.some((b) => b.status === "plant" || b.status === "baut");

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">
        Lade Fotos oder PDFs hoch (Heft, Tafelbild, Arbeitsblatt). Die KI ordnet alles in Themen und baut, was passt: Zusammenfassung, Übungen,
        Lernkarten, Probetest. Du siehst es zuerst als Entwurf – sichtbar wird es erst mit „Übernehmen“.
      </p>
      {!ki.apiKeyVorhanden && (
        <p className="meldung fehler">
          Die KI ist noch nicht eingerichtet. <Link href="/admin/ki">System → KI</Link>
        </p>
      )}
      <HochladenFormular
        faecher={faecher.map((f) => ({ slug: f.slug, name: f.name }))}
        startFach={startFach}
        pruefungen={kommend
          .filter((p) => p.dbId)
          .map((p) => ({ id: p.dbId!, fach: p.fach, text: `${p.titel} · ${(p.kursId && kursName.get(p.kursId)) || p.fachName} · ${datumKurz(p.datum)}` }))}
        accept={MATERIAL_ACCEPT}
        maxMb={await maxDateiMb(ich.rolle)}
        aus={!ki.apiKeyVorhanden}
      />

      {laeuft && <NeuLaden />}
      {liste.length > 0 && (
        <section className="stapel" style={{ gap: 12 }}>
          <h2>Zuletzt</h2>
          {liste.map((b) => (
            <article key={b.id} className={`panel stapel bau-karte${b.status === "fertig" ? " fertig" : ""}`} style={{ gap: 10 }}>
              <div className="reihe" style={{ justifyContent: "space-between" }}>
                <b>
                  {faecher.find((f) => f.slug === b.fach)?.name ?? b.fach}
                  {b.stufe ? ` · ${stufeName(b.stufe)}` : ""}
                  {b.wofuer ? ` · für ${b.wofuer}` : ""}
                </b>
                <span className={`abzeichen${b.status === "fertig" ? " lime" : b.status === "fehler" ? " warn" : " grau"}`}>{STATUS[b.status] ?? b.status}</span>
              </div>
              <p className="leise klein">
                {datumMitZeit(b.erstelltAm)} · {Array.isArray(b.materialIds) ? b.materialIds.length : 0} Dateien
              </p>
              {b.fehler && <p className="meldung fehler klein">{b.fehler}</p>}
              {b.plan?.hinweis && <p className="klein">💬 {b.plan.hinweis}</p>}
              {b.plan?.themen.map((t) => (
                <div key={t.themaId} className="bau-thema">
                  <p>
                    <b>{t.titel}</b> {t.neu ? <span className="abzeichen grau">neues Thema</span> : <span className="abzeichen grau">kommt dazu</span>}
                  </p>
                  <ul className="einfach-liste klein">
                    {t.seiten.map((s, i) => (
                      <li key={i}>
                        {s.seiteId ? <Link href={`/unterricht/stoff/seite/${s.seiteId}`}>{s.titel}</Link> : <span>{s.titel}</span>}{" "}
                        <span className="leise">
                          {s.status === "uebernommen" || s.seiteId ? "✓" : s.status === "fehler" ? `– ${s.hinweis || "Fehler"}` : s.status === "laeuft" ? "– wird gebaut …" : "– wartet"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {(b.status === "fertig" || b.status === "fehler") && <BauEntscheiden id={b.id} fertig={b.status === "fertig"} />}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
