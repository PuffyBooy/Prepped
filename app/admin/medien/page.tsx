import type { Metadata } from "next";
import Link from "next/link";
import Auswahl from "@/components/Auswahl";
import AutoFilter from "@/components/AutoFilter";
import { faecherLesen } from "@/lib/inhalte";
import { doppelteDateien } from "@/lib/material";
import { ARTEN, medienKopf, medienListe, medienOrdner, ordnerLesen, ordnerWert, PRO_SEITE, SORTIERUNGEN, type Art, type OrdnerEintrag, type Sortierung } from "@/lib/medienablage";
import { materialFundorte } from "@/lib/mediathek";
import { adminPflicht } from "@/lib/session";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeit } from "@/lib/zeit";
import { transkriptStand } from "@/lib/zeitmarken";
import { videoLinkLesen } from "@/lib/bloecke";
import { OrdnerKasten, ZeileAktionen, ZusammenlegenKnopf } from "./Medien";
import css from "./medien.module.css";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Props = { searchParams: Promise<{ o?: string; q?: string; art?: string; sort?: string; seite?: string }> };

/** Größe lesbar: unter 1 MB in KB, ab 1 GB in GB */
function groesse(b: number, sprache: Sprache = "de") {
  const komma = sprache === "de" ? "," : ".";
  if (b <= 0) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(b < 10 * 1024 ** 2 ? 1 : 0).replace(".", komma)} MB`;
  return `${(b / 1024 ** 3).toFixed(1).replace(".", komma)} GB`;
}

function symbol(m: { art: string; typ: string }) {
  if (m.art === "link") return "🔗";
  if (m.art === "video") return "🎬";
  if (m.typ === "application/pdf") return "📄";
  if (m.typ.startsWith("audio/")) return "🎧";
  if (m.typ.startsWith("image/")) return "🖼️";
  return "📎";
}

/**
 * Admin → Medien → Medienablage: alle Dateien, Videos und Links aller Lehrkräfte an einem Ort. Suchen, filtern, nach „Ordnern“
 * (Fach, Schule, Person, ohne Thema, doppelt, groß, unbenutzt) eingrenzen – alles in der Adresse, damit Links teilbar sind.
 * Seitenweise (50 pro Seite), gefiltert und sortiert in der Datenbank (lib/medienablage.ts).
 */
export default async function MedienSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const zahl = (n: number) => n.toLocaleString(SPRACHEN[sprache].intl);
  const gr = (b: number) => groesse(b, sprache);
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
  const ordnerTreffer = [...ordnerListe.besondere, ...ordnerListe.faecher, ...ordnerListe.schulen, ...ordnerListe.personen].find((x) => x.wert === o);
  const ordnerName = (ordnerTreffer && t.ordnerName(ordnerTreffer)) ?? (ordner.art === "fach" ? (fachNamen.get(ordner.fach) ?? ordner.fach) : t.alle);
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
      <span>{t.ordnerName(x)}</span>
      <span>
        {zahl(x.n)} · {gr(x.bytes)}
      </span>
    </Link>
  );
  const filterAn = Boolean(suche.trim() || art || o);

  return (
    <div className="stapel">
      <section className="panel stapel" aria-label={t.ueberblick} data-medien-kopf>
        <p className="leise" style={{ margin: 0 }}>
          {t.kopfHinweis}{" "}
          <Link href="/admin/material">{t.kopfLink}</Link>
          {t.kopfNach}
        </p>
        <div className="zahlen">
          <div className="zahl-kachel" data-kopf="speicher" data-bytes={kopf.bytes}>
            <b>{gr(kopf.bytes)}</b>
            <span>{t.speicher(zahl(kopf.dateienImSpeicher))}</span>
          </div>
          <div className="zahl-kachel" data-kopf="eintraege" data-anzahl={kopf.eintraege}>
            <b>{zahl(kopf.eintraege)}</b>
            <span>{t.eintraege(zahl(kopf.eintraege), zahl(kopf.dateien), zahl(kopf.videos), zahl(kopf.links))}</span>
          </div>
          <div className="zahl-kachel" data-kopf="gespart" data-bytes={kopf.gespart}>
            <b>{gr(kopf.gespart)}</b>
            <span>{t.gespart(zahl(kopf.verkleinert))}</span>
          </div>
          <div className="zahl-kachel" data-kopf="doppelt" data-bytes={kopf.doppeltSparen}>
            <b>{gr(kopf.doppeltSparen)}</b>
            <span>
              {kopf.doppeltGruppen > 0 ? (
                <Link href={link({ o: "doppelt", q: undefined, art: undefined, seite: undefined }) + "#zusammenlegen"}>{t.doppelteZusammenlegen}</Link>
              ) : (
                t.keineDoppelten
              )}
            </span>
          </div>
        </div>
      </section>

      <div className={css.raster}>
        <OrdnerKasten titel={t.ordner}>
          <nav aria-label={t.ordner} className="stapel" style={{ gap: 0 }}>
            <div className={css.gruppe}>{ordnerListe.besondere.map(ordnerLink)}</div>
            {ordnerListe.faecher.length > 0 && (
              <div className={css.gruppe}>
                <h3>{t.nachFach}</h3>
                {ordnerListe.faecher.map(ordnerLink)}
              </div>
            )}
            {ordnerListe.schulen.length > 0 && (
              <div className={css.gruppe}>
                <h3>{t.nachSchule}</h3>
                {ordnerListe.schulen.map(ordnerLink)}
              </div>
            )}
            {ordnerListe.personen.length > 0 && (
              <div className={css.gruppe}>
                <h3>{t.nachPerson}</h3>
                {ordnerListe.personen.map(ordnerLink)}
                <p className="leise klein" style={{ margin: "4px 8px 0" }}>
                  {t.personenHinweis} <Link href="/admin/nutzer">{t.personen}</Link>.
                </p>
              </div>
            )}
          </nav>
        </OrdnerKasten>

        <section className="panel stapel" aria-label={t.medien} data-medien-liste style={{ minWidth: 0 }}>
          <h2>{ordnerName}</h2>
          <AutoFilter className="reihe" action="/admin/medien">
            {o && <input type="hidden" name="o" value={o} />}
            <input
              className="eingabe"
              name="q"
              type="search"
              defaultValue={suche}
              placeholder={t.suchePlatzhalter}
              style={{ flex: "1 1 220px", width: "auto" }}
              aria-label={t.suchen}
              data-medien-suche
            />
            <Auswahl className="eingabe" name="art" defaultValue={art ?? ""} style={{ width: "auto" }} aria-label={t.art}>
              <option value="">{t.alleArten}</option>
              {Object.entries(t.arten).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Auswahl>
            <Auswahl className="eingabe" name="sort" defaultValue={sort} style={{ width: "auto" }} aria-label={t.sortieren}>
              {Object.entries(t.sortierungen).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Auswahl>
            {filterAn && (
              <Link href="/admin/medien" className="knopf geist klein">
                {t.zuruecksetzen}
              </Link>
            )}
          </AutoFilter>
          <p className="leise klein" style={{ margin: 0 }} data-treffer={liste.anzahl} data-bytes={liste.bytes}>
            {t.anzahl(liste.anzahl, zahl(liste.anzahl))} · {gr(liste.bytes)}
            {liste.seiten > 1 && t.seiteVon(zahl(liste.seite), zahl(liste.seiten))}
          </p>

          {ordner.art === "doppelt" && doppelt.length > 0 && (
            <div className="stapel" id="zusammenlegen" style={{ gap: 8 }}>
              <h3>{t.zusammenlegen}</h3>
              <p className="leise klein" style={{ margin: 0 }}>
                {t.zusammenlegenHinweis}
              </p>
              <ul className="einfach-liste stapel" style={{ gap: 6 }}>
                {doppelt.slice(0, 30).map((g) => (
                  <li key={g.sha256} className="reihe" style={{ justifyContent: "space-between" }}>
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                      {[...new Set(g.eintraege.map((e) => e.titel))].slice(0, 3).join(", ")} · {t.kopien(g.dateien)} · <b>{gr(g.sparen)}</b> {t.frei}
                    </span>
                    <ZusammenlegenKnopf sha256={g.sha256} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {liste.zeilen.length === 0 ? (
            <p className="leise">{filterAn ? t.nichtsGefunden : t.nochKeinMaterial}</p>
          ) : (
            <ul className={css.liste}>
              {liste.zeilen.map((m) => {
                const orte = fundorte.get(m.id) ?? [];
                const istVideo = m.art === "video" || (m.art === "link" && Boolean(videoLinkLesen(m.url)));
                const tr = istVideo ? transkriptStand(m) : null;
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
                        {m.art !== "link" && ` · ${gr(m.groesse)}`}
                        {m.teilen > 1 && t.geteilt(m.teilen - 1)}
                        {m.verkleinernStatus === "fertig" && m.verkleinernVorher ? t.verkleinertVon(gr(m.verkleinernVorher)) : ""}
                      </span>
                      <span className={css.leiseZeile}>
                        {m.besitzerId && m.besitzer ? (
                          <Link href={`/admin/nutzer?q=${encodeURIComponent(m.benutzername ?? m.besitzer)}`} data-medien-besitzer>
                            {m.besitzer}
                          </Link>
                        ) : (
                          t.geloescht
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
                          t.ohneThema
                        )}
                        {" · "}
                        {datumMitZeit(m.erstelltAm)}
                      </span>
                      <span className="reihe" style={{ gap: 6 }}>
                        {tr && (
                          <span className={`abzeichen${tr.status === "fertig" ? " gruen" : tr.status === "fehler" ? "" : " grau"}`} title={tr.fehler ?? undefined} data-medien-transkript={tr.status || "keins"}>
                            {t.transkript[tr.status] ?? tr.status}
                          </span>
                        )}
                        {orte.length === 0 ? (
                          <span className="abzeichen grau" data-medien-verwendet="0">
                            {t.nirgendsVerwendet}
                          </span>
                        ) : (
                          <details data-medien-verwendet={orte.length}>
                            <summary className="klein" style={{ cursor: "pointer" }}>
                              {t.verwendetAuf(orte.length)}
                            </summary>
                            <ul className="klein" style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                              {orte.map((s) => (
                                <li key={s.seiteId}>
                                  <Link href={`/unterricht/stoff/thema/${s.themaId}`}>{themaNamen.get(s.themaId) ?? s.themaId}</Link>
                                  {" → "}
                                  <Link href={`/unterricht/stoff/seite/${s.seiteId}`}>{s.titel}</Link>
                                  {!s.sichtbar && <span className="leise">{t.unsichtbar}</span>}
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
            <nav className={css.blaettern} aria-label={t.seiten}>
              {liste.seite > 1 ? (
                <Link className="knopf geist klein" href={link({ seite: liste.seite - 1 })}>
                  {t.zurueck}
                </Link>
              ) : (
                <span />
              )}
              <span className="leise klein">
                {t.bereich(zahl((liste.seite - 1) * PRO_SEITE + 1), zahl(Math.min(liste.seite * PRO_SEITE, liste.anzahl)), zahl(liste.anzahl))}
              </span>
              {liste.seite < liste.seiten ? (
                <Link className="knopf geist klein" href={link({ seite: liste.seite + 1 })} data-medien-weiter>
                  {t.weiter}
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
