import Link from "next/link";
import Auswahl from "@/components/Auswahl";
import AutoFilter from "@/components/AutoFilter";
import { faecherLesen } from "@/lib/inhalte";
import { doppelteDateien } from "@/lib/material";
import { ARTEN, medienKopf, medienListe, medienOrdner, ordnerLesen, ordnerWert, PRO_SEITE, SORTIERUNGEN, type Art, type OrdnerEintrag, type Sortierung } from "@/lib/medienablage";
import { materialFundorte } from "@/lib/mediathek";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import { transkriptStand } from "@/lib/zeitmarken";
import { videoLinkLesen } from "@/lib/bloecke";
import { OrdnerKasten, ZeileAktionen, ZusammenlegenKnopf } from "./Medien";
import css from "./medien.module.css";

export const metadata = { title: "Medienablage" };

type Props = { searchParams: Promise<{ o?: string; q?: string; art?: string; sort?: string; seite?: string }> };

/** Größe lesbar: unter 1 MB in KB, ab 1 GB in GB */
function groesse(b: number) {
  if (b <= 0) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(b < 10 * 1024 ** 2 ? 1 : 0).replace(".", ",")} MB`;
  return `${(b / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
}
const zahl = (n: number) => n.toLocaleString("de-AT");

function symbol(m: { art: string; typ: string }) {
  if (m.art === "link") return "🔗";
  if (m.art === "video") return "🎬";
  if (m.typ === "application/pdf") return "📄";
  if (m.typ.startsWith("audio/")) return "🎧";
  if (m.typ.startsWith("image/")) return "🖼️";
  return "📎";
}

const TRANSKRIPT = { "": "kein Transkript", wartet: "Transkript wartet", laeuft: "Transkript läuft", fertig: "Transkript fertig", fehler: "Transkript-Fehler" } as const;

/**
 * Admin → Medien → Medienablage: alle Dateien, Videos und Links aller Lehrkräfte an einem Ort. Suchen, filtern, nach „Ordnern“
 * (Fach, Schule, Person, ohne Thema, doppelt, groß, unbenutzt) eingrenzen – alles in der Adresse, damit Links teilbar sind.
 * Seitenweise (50 pro Seite), gefiltert und sortiert in der Datenbank (lib/medienablage.ts).
 */
export default async function MedienSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  const ich = await adminPflicht();
  const p = await searchParams;
  const ordner = ordnerLesen(p.o);
  const o = ordnerWert(ordner);
  const art = Object.hasOwn(ARTEN, p.art ?? "") ? (p.art as Art) : undefined;
  const sort: Sortierung = Object.hasOwn(SORTIERUNGEN, p.sort ?? "") ? (p.sort as Sortierung) : "neu";
  const suche = (p.q ?? "").slice(0, 100);
  const seite = Math.max(1, Number.parseInt(p.seite ?? "1", 10) || 1);

  const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
  const fachNamen = new Map(faecher.map((f) => [f.slug, f.name]));
  const themaNamen = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, `${f.name} · ${t.titel}`] as const)));
  const themaTitel = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, t.titel] as const)));
  const [kopf, ordnerListe, liste, doppelt] = await Promise.all([
    medienKopf(),
    medienOrdner(ordner, fachNamen),
    medienListe({ ordner, suche, art, sortierung: sort, seite }),
    ordner.art === "doppelt" ? doppelteDateien(ich) : Promise.resolve([]),
  ]);
  const fundorte = await materialFundorte(liste.zeilen.map((z) => z.id));

  const link = (aend: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    const alle = { o, q: suche, art, sort: sort === "neu" ? undefined : sort, seite: undefined, ...aend };
    for (const [k, v] of Object.entries(alle)) if (v !== undefined && v !== "" && !(k === "seite" && Number(v) === 1)) q.set(k, String(v));
    const t = q.toString();
    return `/admin/medien${t ? `?${t}` : ""}`;
  };
  const ordnerName =
    [...ordnerListe.besondere, ...ordnerListe.faecher, ...ordnerListe.schulen, ...ordnerListe.personen].find((x) => x.wert === o)?.name ??
    (ordner.art === "fach" ? (fachNamen.get(ordner.fach) ?? ordner.fach) : "Alle");
  const ordnerLink = (x: OrdnerEintrag) => (
    <Link
      key={x.wert || "alle"}
      href={link({ o: x.wert || undefined, seite: undefined })}
      className={css.ordnerLink}
      aria-current={x.wert === o ? "page" : undefined}
      data-ordner={x.wert || "alle"}
      data-anzahl={x.n}
      data-bytes={x.bytes}
    >
      <span>{x.name}</span>
      <span>
        {zahl(x.n)} · {groesse(x.bytes)}
      </span>
    </Link>
  );
  const filterAn = Boolean(suche.trim() || art || o);

  return (
    <div className="stapel">
      <section className="panel stapel" aria-label="Überblick" data-medien-kopf>
        <p className="leise" style={{ margin: 0 }}>
          Alle Dateien, Videos und Links an einem Ort – von allen Lehrkräften und Schulen. Grenzen, Transkription und Verkleinern stellst du unter{" "}
          <Link href="/admin/material">Einstellungen</Link> ein.
        </p>
        <div className="zahlen">
          <div className="zahl-kachel" data-kopf="speicher" data-bytes={kopf.bytes}>
            <b>{groesse(kopf.bytes)}</b>
            <span>Speicher · {zahl(kopf.dateienImSpeicher)} Dateien (jede einmal gezählt)</span>
          </div>
          <div className="zahl-kachel" data-kopf="eintraege" data-anzahl={kopf.eintraege}>
            <b>{zahl(kopf.eintraege)}</b>
            <span>
              Einträge · {zahl(kopf.dateien)} Dateien, {zahl(kopf.videos)} Videos, {zahl(kopf.links)} Links
            </span>
          </div>
          <div className="zahl-kachel" data-kopf="gespart" data-bytes={kopf.gespart}>
            <b>{groesse(kopf.gespart)}</b>
            <span>durch Verkleinern gespart ({zahl(kopf.verkleinert)} Dateien)</span>
          </div>
          <div className="zahl-kachel" data-kopf="doppelt" data-bytes={kopf.doppeltSparen}>
            <b>{groesse(kopf.doppeltSparen)}</b>
            <span>
              {kopf.doppeltGruppen > 0 ? (
                <Link href={link({ o: "doppelt", q: undefined, art: undefined, seite: undefined }) + "#zusammenlegen"}>Doppelte zusammenlegen →</Link>
              ) : (
                "keine doppelten Dateien"
              )}
            </span>
          </div>
        </div>
      </section>

      <div className={css.raster}>
        <OrdnerKasten titel="Ordner">
          <nav aria-label="Ordner" className="stapel" style={{ gap: 0 }}>
            <div className={css.gruppe}>{ordnerListe.besondere.map(ordnerLink)}</div>
            {ordnerListe.faecher.length > 0 && (
              <div className={css.gruppe}>
                <h3>Nach Fach</h3>
                {ordnerListe.faecher.map(ordnerLink)}
              </div>
            )}
            {ordnerListe.schulen.length > 0 && (
              <div className={css.gruppe}>
                <h3>Nach Schule</h3>
                {ordnerListe.schulen.map(ordnerLink)}
              </div>
            )}
            {ordnerListe.personen.length > 0 && (
              <div className={css.gruppe}>
                <h3>Nach Person</h3>
                {ordnerListe.personen.map(ordnerLink)}
                <p className="leise klein" style={{ margin: "4px 8px 0" }}>
                  Die 30 mit dem meisten Platz. Andere: über die Suche oder <Link href="/admin/nutzer">Personen</Link>.
                </p>
              </div>
            )}
          </nav>
        </OrdnerKasten>

        <section className="panel stapel" aria-label="Medien" data-medien-liste style={{ minWidth: 0 }}>
          <h2>{ordnerName}</h2>
          <AutoFilter className="reihe" action="/admin/medien">
            {o && <input type="hidden" name="o" value={o} />}
            <input
              className="eingabe"
              name="q"
              type="search"
              defaultValue={suche}
              placeholder="Titel, Dateiname, Person, Thema …"
              style={{ flex: "1 1 220px", width: "auto" }}
              aria-label="Suchen"
              data-medien-suche
            />
            <Auswahl className="eingabe" name="art" defaultValue={art ?? ""} style={{ width: "auto" }} aria-label="Art">
              <option value="">Alle Arten</option>
              {Object.entries(ARTEN).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Auswahl>
            <Auswahl className="eingabe" name="sort" defaultValue={sort} style={{ width: "auto" }} aria-label="Sortieren">
              {Object.entries(SORTIERUNGEN).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Auswahl>
            {filterAn && (
              <Link href="/admin/medien" className="knopf geist klein">
                Zurücksetzen
              </Link>
            )}
          </AutoFilter>
          <p className="leise klein" style={{ margin: 0 }} data-treffer={liste.anzahl} data-bytes={liste.bytes}>
            {zahl(liste.anzahl)} {liste.anzahl === 1 ? "Eintrag" : "Einträge"} · {groesse(liste.bytes)}
            {liste.seiten > 1 && ` · Seite ${zahl(liste.seite)} von ${zahl(liste.seiten)}`}
          </p>

          {ordner.art === "doppelt" && doppelt.length > 0 && (
            <div className="stapel" id="zusammenlegen" style={{ gap: 8 }}>
              <h3>Zusammenlegen</h3>
              <p className="leise klein" style={{ margin: 0 }}>
                Gleiche Dateien (gleicher Fingerabdruck), die getrennt gespeichert sind. Nach dem Zusammenlegen nutzen alle Einträge eine Datei – Titel, Themen und
                Seiten bleiben, wie sie sind.
              </p>
              <ul className="einfach-liste stapel" style={{ gap: 6 }}>
                {doppelt.slice(0, 30).map((g) => (
                  <li key={g.sha256} className="reihe" style={{ justifyContent: "space-between" }}>
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                      {[...new Set(g.eintraege.map((e) => e.titel))].slice(0, 3).join(", ")} · {g.dateien} Kopien · <b>{groesse(g.sparen)}</b> frei
                    </span>
                    <ZusammenlegenKnopf sha256={g.sha256} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {liste.zeilen.length === 0 ? (
            <p className="leise">{filterAn ? "Nichts gefunden." : "Noch kein Material."}</p>
          ) : (
            <ul className={css.liste}>
              {liste.zeilen.map((m) => {
                const orte = fundorte.get(m.id) ?? [];
                const istVideo = m.art === "video" || (m.art === "link" && Boolean(videoLinkLesen(m.url)));
                const t = istVideo ? transkriptStand(m) : null;
                const oeffnen = m.art === "link" ? m.url || null : m.hatDatei ? `/api/material/${m.id}` : null;
                const [fach] = (m.themaId ?? "").split("/");
                return (
                  <li key={m.id} className={css.zeile} data-material-id={m.id}>
                    <div className={css.vorschau} aria-hidden>
                      {m.hatDatei && /^image\/(jpeg|png|webp|gif)$/.test(m.typ) ? (
                        // eslint-disable-next-line @next/next/no-img-element -- geschützte Auslieferung, kein next/image
                        <img src={`/api/material/${m.id}`} alt="" loading="lazy" decoding="async" />
                      ) : (
                        symbol(m)
                      )}
                    </div>
                    <div className={css.text}>
                      <b data-medien-titel-text>{m.titel}</b>
                      <span className={css.leiseZeile}>
                        {m.art === "link" ? m.url : m.dateiname}
                        {m.art !== "link" && ` · ${groesse(m.groesse)}`}
                        {m.teilen > 1 && ` · Datei geteilt mit ${m.teilen - 1} ${m.teilen === 2 ? "Eintrag" : "Einträgen"}`}
                        {m.verkleinernStatus === "fertig" && m.verkleinernVorher ? ` · verkleinert von ${groesse(m.verkleinernVorher)}` : ""}
                      </span>
                      <span className={css.leiseZeile}>
                        {m.besitzerId && m.besitzer ? (
                          <Link href={`/admin/nutzer?q=${encodeURIComponent(m.benutzername ?? m.besitzer)}`} data-medien-besitzer>
                            {m.besitzer}
                          </Link>
                        ) : (
                          "(gelöscht)"
                        )}
                        {" · "}
                        {m.themaId ? (
                          <>
                            <Link href={link({ o: `fach:${fach}`, seite: undefined })}>{fachNamen.get(fach) ?? fach}</Link>
                            {" · "}
                            <Link href={`/unterricht/stoff/thema/${m.themaId}`} data-medien-thema>
                              {themaTitel.get(m.themaId) ?? m.themaId}
                            </Link>
                          </>
                        ) : (
                          "ohne Thema"
                        )}
                        {" · "}
                        {datumMitZeit(m.erstelltAm)}
                      </span>
                      <span className="reihe" style={{ gap: 6 }}>
                        {t && (
                          <span className={`abzeichen${t.status === "fertig" ? " gruen" : t.status === "fehler" ? "" : " grau"}`} title={t.fehler ?? undefined} data-medien-transkript={t.status || "keins"}>
                            {TRANSKRIPT[t.status] ?? t.status}
                          </span>
                        )}
                        {orte.length === 0 ? (
                          <span className="abzeichen grau" data-medien-verwendet="0">
                            nirgends verwendet
                          </span>
                        ) : (
                          <details data-medien-verwendet={orte.length}>
                            <summary className="klein" style={{ cursor: "pointer" }}>
                              auf {orte.length} {orte.length === 1 ? "Seite" : "Seiten"} verwendet
                            </summary>
                            <ul className="klein" style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                              {orte.map((s) => (
                                <li key={s.seiteId}>
                                  <Link href={`/unterricht/stoff/thema/${s.themaId}`}>{themaNamen.get(s.themaId) ?? s.themaId}</Link>
                                  {" → "}
                                  <Link href={`/unterricht/stoff/seite/${s.seiteId}`}>{s.titel}</Link>
                                  {!s.sichtbar && <span className="leise"> (unsichtbar)</span>}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </span>
                    </div>
                    <ZeileAktionen id={m.id} titel={m.titel} oeffnen={oeffnen} verwendet={orte.length} teilen={m.teilen} />
                  </li>
                );
              })}
            </ul>
          )}

          {liste.seiten > 1 && (
            <nav className={css.blaettern} aria-label="Seiten">
              {liste.seite > 1 ? (
                <Link className="knopf geist klein" href={link({ seite: liste.seite - 1 })}>
                  ← Zurück
                </Link>
              ) : (
                <span />
              )}
              <span className="leise klein">
                {zahl((liste.seite - 1) * PRO_SEITE + 1)}–{zahl(Math.min(liste.seite * PRO_SEITE, liste.anzahl))} von {zahl(liste.anzahl)}
              </span>
              {liste.seite < liste.seiten ? (
                <Link className="knopf geist klein" href={link({ seite: liste.seite + 1 })} data-medien-weiter>
                  Weiter →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
