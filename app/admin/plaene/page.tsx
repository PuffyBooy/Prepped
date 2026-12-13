import Link from "next/link";
import SchulFilter from "@/components/SchulFilter";
import SortierKopf from "@/components/SortierKopf";
import { idAusText } from "@/lib/eingaben";
import { codeAnzeigen, plaeneLesen, startphaseLesen, startphaseStand } from "@/lib/plaene";
import { codesListe, gueltigeZuweisungen, klassenZurAuswahl, schulenDerZuweisungen, schulenZurAuswahl, ZIEL_TEXT } from "@/lib/plaene-admin";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { sortierungLesen, vergleichen } from "@/lib/sortierung";
import { AUFGABEN, datumDeutsch, FUNKTIONS_LISTE, GRENZEN_LISTE } from "@/lib/plaene-katalog";
import { adminPflicht } from "@/lib/session";
import { KI_MODELLE } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";
import { BeendenKnopf, CodeAktivKnopf, CodesFormular, PlanFormular, StartphaseFormular, ZuweisenFormular } from "./Formulare";
import GruppenPassBereich from "./GruppenPassBereich";
import BezahlenBereich from "./BezahlenBereich";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn } from "../system/datum";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Admin → Pläne (Etappe 3): Startphase, Pläne bearbeiten, Pläne zuweisen, Einlösecodes */
const SPALTEN = ["plan", "an", "schule", "bis", "woher"] as const;

export default async function PlaeneSeite({ searchParams }: { searchParams: Promise<{ schule?: string; klasse?: string; zschule?: string; sort?: string; richtung?: string }> }) {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const GRUND_TEXT = t.grund;
  const datumKurz = (d: Parameters<typeof datumKurzIn>[0]) => datumKurzIn(d, sprache);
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
    funktionen: FUNKTIONS_LISTE.map((id) => ({ id, name: t.funktionen[id].name, text: t.funktionen[id].text })),
    grenzen: GRENZEN_LISTE.map((id) => ({ id, name: t.grenzen[id].name, einheit: t.grenzen[id].einheit })),
    aufgaben: (Object.keys(AUFGABEN) as (keyof typeof AUFGABEN)[]).map((id) => ({ id, name: t.aufgaben[id] })),
    modelle: KI_MODELLE.map((m) => ({ id: m.id, name: m.name })),
  };
  const planWahl = plaene.map((p) => ({ id: String(p.id), name: p.name + (p.aktiv ? "" : t.aus) }));
  const vorwahl = vorSchule ? { art: "schule", id: String(vorSchule) } : vorKlasse ? { art: "klasse", id: String(vorKlasse) } : null;

  let standText: string;
  if (!startphase.an) standText = t.ausgeschaltet;
  else if (stand.aktiv) standText = t.laeuftNoch(stand.tageRest, datumDeutsch(stand.bis));
  else standText = t.vorbei(datumDeutsch(stand.bis));

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="sticker gerade la-startphase stapel" id="startphase">
        <div className="la-sp-kopf">
          <div>
            <span className="la-kicker">{t.startphase}</span>
            <p className="klein" id="startphase-stand" data-aktiv={stand.aktiv ? "ja" : "nein"}>
              <b>{standText}</b>
              {stand.vorankuendigung && t.bannerLaeuft}
            </p>
          </div>
          {startphase.an && stand.aktiv && (
            <div className="la-sp-zahl" aria-hidden>
              <b>{stand.tageRest}</b>
              <span>{t.tage(stand.tageRest)}</span>
            </div>
          )}
        </div>
        <p className="leise klein">
          {t.startphaseHilfe}
          {startphase.gruenderMonate > 0 && t.gruender(startphase.gruenderMonate)}
        </p>
        <StartphaseFormular w={startphase} />
      </section>

      <section className="panel stapel" id="plaene">
        <h2>{t.plaene}</h2>
        <p className="leise klein">
          {t.plaeneHilfe} <Link href="/admin/ki">{t.adminKi}</Link>.
        </p>
        {plaene.map((p) => (
          <details key={p.id} className="stapel" open={p.schluessel === "plus"} id={`plan-${p.schluessel}`}>
            <summary>
              <b>{p.name}</b> <span className="leise klein">({p.schluessel})</span>
              {!p.aktiv && <span className="abzeichen grau">{t.abzeichenAus}</span>}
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

      <BezahlenBereich />

      <section className="panel stapel" id="zuweisungen">
        <h2>{t.zuweisungen}</h2>
        <p className="leise klein">{t.zuweisungenHilfe}</p>
        <ZuweisenFormular
          plaene={planWahl}
          klassen={klassen.map((k) => ({ id: String(k.id), name: k.schuljahr ? `${k.name} (${k.schuljahr})` : k.name }))}
          schulen={schulen.map((s) => ({ id: String(s.id), name: s.ort ? `${s.name}, ${s.ort}` : s.name }))}
          vorwahl={vorwahl}
        />
        <SchulFilter schulen={filterSchulen} wert={zSchule === null ? "" : String(zSchule)} param="zschule" />
        {zuweisungenListe.length === 0 ? (
          <p className="leise klein">{zuweisungen.length ? t.keinePasst : t.keineZuweisungen}</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="zuweisungen-liste">
              <thead>
                <tr>
                  <SortierKopf nach="plan" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    {t.plan}
                  </SortierKopf>
                  <SortierKopf nach="an" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    {t.an}
                  </SortierKopf>
                  <SortierKopf nach="schule" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    {t.schule}
                  </SortierKopf>
                  <SortierKopf nach="bis" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    {t.bis}
                  </SortierKopf>
                  <SortierKopf nach="woher" aktuell={sortierung} pfad="/admin/plaene" params={params}>
                    {t.woher}
                  </SortierKopf>
                  <th>{t.notiz}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {zuweisungenListe.map((z) => (
                  <tr key={z.id} data-zuweisung={z.id}>
                    <td>{z.planName}</td>
                    <td>
                      <span className="leise klein">{t.ziel[z.zielArt] ?? ZIEL_TEXT[z.zielArt] ?? z.zielArt}:</span>{" "}
                      {z.zielArt === "schule" ? <Link href={`/admin/schulen/${z.zielId}`}>{z.zielName}</Link> : z.zielName}
                    </td>
                    <td className="klein">{zSchulen.get(z.id)?.name ?? <span className="leise">–</span>}</td>
                    <td className="klein">{z.bis ? datumKurz(z.bis) : t.ohneEnde}</td>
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
        <h2>{t.codesTitel}</h2>
        <p className="leise klein">{t.codesHilfe}</p>
        <CodesFormular plaene={planWahl} />
        {codes.length === 0 ? (
          <p className="leise klein">{t.keineCodes}</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="codes-liste">
              <thead>
                <tr>
                  <th>{t.code}</th>
                  <th>{t.plan}</th>
                  <th>{t.eingeloest}</th>
                  <th>{t.einloesbarBis}</th>
                  <th>{t.notiz}</th>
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
                        {!c.aktiv && <span className="abzeichen grau">{t.abzeichenAus}</span>}
                        {c.aktiv && abgelaufen && <span className="abzeichen grau">{t.abgelaufen}</span>}
                      </td>
                      <td>
                        {c.planName} <span className="leise klein">{t.tageAnzahl(c.laufzeitTage)}</span>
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
                      <td className="klein">{c.gueltigBis ? datumDeutsch(c.gueltigBis) : t.ohneEnde}</td>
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
