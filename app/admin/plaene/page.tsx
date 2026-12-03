import Link from "next/link";
import SchulFilter from "@/components/SchulFilter";
import SortierKopf from "@/components/SortierKopf";
import { idAusText } from "@/lib/eingaben";
import { codeAnzeigen, plaeneLesen, startphaseLesen, startphaseStand } from "@/lib/plaene";
import { codesListe, gueltigeZuweisungen, klassenZurAuswahl, schulenDerZuweisungen, schulenZurAuswahl, ZIEL_TEXT } from "@/lib/plaene-admin";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { sortierungLesen, vergleichen } from "@/lib/sortierung";
import { AUFGABEN, datumDeutsch, FUNKTIONEN, FUNKTIONS_LISTE, GRENZEN, GRENZEN_LISTE } from "@/lib/plaene-katalog";
import { adminPflicht } from "@/lib/session";
import { KI_MODELLE } from "@/lib/tutor";
import { datumKurz, heuteInWien } from "@/lib/zeit";
import { BeendenKnopf, CodeAktivKnopf, CodesFormular, PlanFormular, StartphaseFormular, ZuweisenFormular } from "./Formulare";
import GruppenPassBereich from "./GruppenPassBereich";

export const metadata = { title: "Pläne" };

const GRUND_TEXT: Record<string, string> = { manuell: "von Hand", code: "Code", gruender: "Gründer", kauf: "Kauf" };

/** Admin → Pläne (Etappe 3): Startphase, Pläne bearbeiten, Pläne zuweisen, Einlösecodes */
const SPALTEN = ["plan", "an", "schule", "bis", "woher"] as const;

export default async function PlaeneSeite({ searchParams }: { searchParams: Promise<{ schule?: string; klasse?: string; zschule?: string; sort?: string; richtung?: string }> }) {
  await adminPflicht();
  const q = await searchParams;
  const vorSchule = idAusText(q.schule ?? "");
  const vorKlasse = idAusText(q.klasse ?? "");
  const [startphase, stand, plaene, zuweisungen, codes, klassen, schulen] = await Promise.all([
    startphaseLesen(),
    startphaseStand(),
    plaeneLesen(),
    gueltigeZuweisungen(),
    codesListe(),
    klassenZurAuswahl(),
    schulenZurAuswahl(vorSchule),
  ]);
  const heute = heuteInWien();
  // Etappe 8: Zuweisungen nach Schule filtern (?zschule=, ?schule= wählt schon die Schule im Formular vor) und sortieren
  const zSchule = schulFilterLesen(q.zschule);
  const sortierung = sortierungLesen(q, SPALTEN, { nach: "plan", richtung: "auf" });
  const params = { zschule: q.zschule, sort: q.sort, richtung: q.richtung };
  const [zSchulen, filterSchulen] = await Promise.all([schulenDerZuweisungen(zuweisungen), schulenMitPersonen()]);
  const zuweisungenListe = zuweisungen
    .filter((z) => {
      const ids = zSchulen.get(z.id)?.ids ?? [];
      return zSchule === null || (zSchule === "ohne" ? ids.length === 0 : ids.includes(zSchule));
    })
    .sort((a, b) => {
      const r = sortierung.richtung;
      if (sortierung.nach === "an") return vergleichen(a.zielName, b.zielName, r);
      if (sortierung.nach === "schule") return vergleichen(zSchulen.get(a.id)?.name, zSchulen.get(b.id)?.name, r);
      if (sortierung.nach === "bis") return vergleichen(a.bis, b.bis, r);
      if (sortierung.nach === "woher") return vergleichen(GRUND_TEXT[a.grund] ?? a.grund, GRUND_TEXT[b.grund] ?? b.grund, r);
      return vergleichen(a.planName, b.planName, r) || vergleichen(a.zielName, b.zielName, "auf");
    });
  const katalog = {
    funktionen: FUNKTIONS_LISTE.map((id) => ({ id, name: FUNKTIONEN[id].name, text: FUNKTIONEN[id].text })),
    grenzen: GRENZEN_LISTE.map((id) => ({ id, name: GRENZEN[id].name, einheit: GRENZEN[id].einheit })),
    aufgaben: Object.entries(AUFGABEN).map(([id, name]) => ({ id, name })),
    modelle: KI_MODELLE.map((m) => ({ id: m.id, name: m.name })),
  };
  const planWahl = plaene.map((p) => ({ id: String(p.id), name: p.name + (p.aktiv ? "" : " (aus)") }));
  const vorwahl = vorSchule ? { art: "schule", id: String(vorSchule) } : vorKlasse ? { art: "klasse", id: String(vorKlasse) } : null;

  let standText: string;
  if (!startphase.an) standText = "Ausgeschaltet.";
  else if (stand.aktiv) standText = `Läuft noch ${stand.tageRest} ${stand.tageRest === 1 ? "Tag" : "Tage"} (bis ${datumDeutsch(stand.bis)}).`;
  else standText = `Vorbei (seit ${datumDeutsch(stand.bis)}).`;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="sticker gerade la-startphase stapel" id="startphase">
        <div className="la-sp-kopf">
          <div>
            <span className="la-kicker">Startphase</span>
            <p className="klein" id="startphase-stand" data-aktiv={stand.aktiv ? "ja" : "nein"}>
              <b>{standText}</b>
              {stand.vorankuendigung && " Banner und Mail zum Ende laufen schon."}
            </p>
          </div>
          {startphase.an && stand.aktiv && (
            <div className="la-sp-zahl" aria-hidden>
              <b>{stand.tageRest}</b>
              <span>{stand.tageRest === 1 ? "Tag" : "Tage"}</span>
            </div>
          )}
        </div>
        <p className="leise klein">
          In der Startphase hat jede:r alles aus Plus. Die KI-Grenzen pro Tag und die Kostenbremse gelten trotzdem.
          {startphase.gruenderMonate > 0 && ` Gründer-Vorteil: Wer bis zum Ende registriert ist, hat danach noch ${startphase.gruenderMonate} ${startphase.gruenderMonate === 1 ? "Monat" : "Monate"} Plus.`}
        </p>
        <StartphaseFormular w={startphase} />
      </section>

      <section className="panel stapel" id="plaene">
        <h2>Pläne</h2>
        <p className="leise klein">Was jeder Plan kann. Wer mehrere Pläne hat, bekommt den besten. Modell leer = Vorgabe aus <Link href="/admin/ki">Admin → KI</Link>.</p>
        {plaene.map((p) => (
          <details key={p.id} className="stapel" open={p.schluessel === "plus"} id={`plan-${p.schluessel}`}>
            <summary>
              <b>{p.name}</b> <span className="leise klein">({p.schluessel})</span>
              {!p.aktiv && <span className="abzeichen grau"> aus</span>}
            </summary>
            <PlanFormular
              p={{
                id: p.id,
                schluessel: p.schluessel,
                name: p.name,
                beschreibung: p.beschreibung,
                aktiv: p.aktiv,
                flags: (p.flags ?? {}) as Record<string, boolean>,
                limits: (p.limits ?? {}) as Record<string, number>,
                modelle: (p.modelle ?? {}) as Record<string, string>,
              }}
              k={katalog}
            />
          </details>
        ))}
      </section>

      <GruppenPassBereich />

      <section className="panel stapel" id="zuweisungen">
        <h2>Zuweisungen</h2>
        <p className="leise klein">Gib einer Person, Klasse oder Schule einen Plan. Bei Schulen zählen nur bestätigte Mitglieder.</p>
        <ZuweisenFormular
          plaene={planWahl}
          klassen={klassen.map((k) => ({ id: String(k.id), name: k.schuljahr ? `${k.name} (${k.schuljahr})` : k.name }))}
          schulen={schulen.map((s) => ({ id: String(s.id), name: s.ort ? `${s.name}, ${s.ort}` : s.name }))}
          vorwahl={vorwahl}
        />
        <SchulFilter schulen={filterSchulen} wert={zSchule === null ? "" : String(zSchule)} param="zschule" />
        {zuweisungenListe.length === 0 ? (
          <p className="leise klein">{zuweisungen.length ? "Keine Zuweisung passt zur Schule." : "Noch keine gültigen Zuweisungen."}</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="zuweisungen-liste">
              <thead>
                <tr>
                  <SortierKopf nach="plan" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    Plan
                  </SortierKopf>
                  <SortierKopf nach="an" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    An
                  </SortierKopf>
                  <SortierKopf nach="schule" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    Schule
                  </SortierKopf>
                  <SortierKopf nach="bis" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    Bis
                  </SortierKopf>
                  <SortierKopf nach="woher" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    Woher
                  </SortierKopf>
                  <th>Notiz</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {zuweisungenListe.map((z) => (
                  <tr key={z.id} data-zuweisung={z.id}>
                    <td>{z.planName}</td>
                    <td>
                      <span className="leise klein">{ZIEL_TEXT[z.zielArt] ?? z.zielArt}:</span>{" "}
                      {z.zielArt === "schule" ? <Link href={`/admin/schulen/${z.zielId}`}>{z.zielName}</Link> : z.zielName}
                    </td>
                    <td className="klein">{zSchulen.get(z.id)?.name ?? <span className="leise">–</span>}</td>
                    <td className="klein">{z.bis ? datumKurz(z.bis) : "ohne Ende"}</td>
                    <td className="klein">{GRUND_TEXT[z.grund] ?? z.grund}</td>
                    <td className="klein">{z.notiz}</td>
                    <td>
                      <BeendenKnopf id={z.id} name={z.zielName} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel stapel" id="codes">
        <h2>Einlösecodes</h2>
        <p className="leise klein">Codes zum Verschenken, z. B. für Gewinnspiele oder Pilotschulen. Einlösen kann man sie im eigenen Konto.</p>
        <CodesFormular plaene={planWahl} />
        {codes.length === 0 ? (
          <p className="leise klein">Noch keine Codes.</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="codes-liste">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Plan</th>
                  <th>Eingelöst</th>
                  <th>Einlösbar bis</th>
                  <th>Notiz</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => {
                  const abgelaufen = !!c.gueltigBis && c.gueltigBis < heute;
                  const anzeige = codeAnzeigen(c.code);
                  return (
                    <tr key={c.id} data-code={c.code} className={c.aktiv && !abgelaufen ? undefined : "leise"}>
                      <td className="mono">
                        {anzeige}
                        {!c.aktiv && <span className="abzeichen grau"> aus</span>}
                        {c.aktiv && abgelaufen && <span className="abzeichen grau"> abgelaufen</span>}
                      </td>
                      <td>
                        {c.planName} <span className="leise klein">· {c.laufzeitTage} Tage</span>
                      </td>
                      <td>
                        {c.wer.length > 0 ? (
                          <details>
                            <summary>
                              {c.eingeloest}/{c.maxEinloesungen}
                            </summary>
                            <ul className="klein" style={{ margin: 0, paddingLeft: 16 }}>
                              {c.wer.map((w, i) => (
                                <li key={i}>
                                  {w.name}, {datumKurz(w.am)}
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : (
                          `${c.eingeloest}/${c.maxEinloesungen}`
                        )}
                      </td>
                      <td className="klein">{c.gueltigBis ? datumDeutsch(c.gueltigBis) : "ohne Ende"}</td>
                      <td className="klein">{c.notiz}</td>
                      <td>
                        <CodeAktivKnopf id={c.id} code={anzeige} aktiv={c.aktiv} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
