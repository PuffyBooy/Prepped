"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useSprache } from "@/components/SprachKontext";
import { alsNaechstes, anordnen, plan, pfeilPfad, zeilen, type Kante, type Plan, type Stufe } from "@/lib/wissenslandkarte-netz";
import { kiVorschlagAktion, voraussetzungEntfernen, voraussetzungSetzen, vorschlaegeUebernehmen, type Vorschlag } from "../aktionen";
import { TEXTE } from "../texte";

/**
 * Wissenslandkarte eines Fachs (Browser-Teil): SVG mit Schichten nach Voraussetzungen – quer am Desktop, hoch am Handy
 * (beide gezeichnet, CSS zeigt eines), Seitenblatt zum gewählten Thema und Bearbeiten-Modus für Lehrkräfte/Admin.
 * Rechnungen: lib/wissenslandkarte-netz.ts; Stand je Thema kommt fertig vom Server (lib/wissenslandkarte.ts).
 */

export type KartenThema = {
  id: string;
  slug: string;
  titel: string;
  beschreibung: string;
  stand: number;
  stufe: Stufe;
  aufrufe: number;
  quote: number | null;
  fehlerOffen: number;
  erklaert: number | null;
};

type Props = {
  fach: { slug: string; name: string };
  themen: KartenThema[];
  kanten: (Kante & { herkunft: string })[];
  /** Themen, deren Voraussetzungen diese Person ändern darf (leer = kein Bearbeiten) */
  editierbar: string[];
  /** eigener Stand wird gezeigt (Schüler:innen) – sonst neutrale Karte */
  mitStand: boolean;
  links: { uebungen: boolean; fehlerheft: boolean; erklaeren: boolean };
};

const RING = 2 * Math.PI * 12;

export default function Karte({ fach, themen, kanten, editierbar, mitStand, links }: Props) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [bearbeiten, setBearbeiten] = useState(false);
  const [vorschlaege, setVorschlaege] = useState<Vorschlag[]>([]);
  const [meldung, setMeldungRoh] = useState<{ ok: boolean; text: string; nr: number } | null>(null);
  // fortlaufende Nummer: jede neue Meldung ist erkennbar neu (auch mit gleichem Text)
  const setMeldung = (m: { ok: boolean; text: string } | null) => setMeldungRoh((alt) => (m ? { ...m, nr: (alt?.nr ?? 0) + 1 } : null));
  const [laeuft, starten] = useTransition();
  const [kiLaeuft, setKiLaeuft] = useState(false);
  const [neueVoraussetzung, setNeueVoraussetzung] = useState("");

  const nachId = useMemo(() => new Map(themen.map((x) => [x.id, x])), [themen]);
  const ids = useMemo(() => themen.map((x) => x.id), [themen]);
  // KI-Vorschläge zählen fürs Anordnen mit (sie sind kreisfrei geprüft): so zeigen auch die gestrichelten Pfeile nach rechts
  const reihen = useMemo(() => anordnen(ids, [...kanten, ...vorschlaege]), [ids, kanten, vorschlaege]);
  const echteReihen = useMemo(() => anordnen(ids, kanten), [ids, kanten]);
  const plaene = useMemo(() => ({ quer: plan(reihen, "quer"), hoch: plan(reihen, "hoch") }), [reihen]);
  const stufe = (id: string) => nachId.get(id)?.stufe ?? "neu";
  const naechstes = mitStand ? alsNaechstes(echteReihen, kanten, stufe) : null;
  const darf = useMemo(() => new Set(editierbar), [editierbar]);
  const kannBearbeiten = darf.size > 0;
  const zeigeNetz = kanten.length > 0 || bearbeiten || vorschlaege.length > 0;

  useEffect(() => {
    if (!gewaehlt) return;
    const weg = (e: KeyboardEvent) => e.key === "Escape" && setGewaehlt(null);
    window.addEventListener("keydown", weg);
    return () => window.removeEventListener("keydown", weg);
  }, [gewaehlt]);

  const aktion = (fn: () => Promise<{ ok: boolean; text?: string }>, danach?: () => void) =>
    starten(async () => {
      const r = await fn();
      setMeldung({ ok: r.ok, text: r.text ?? (r.ok ? t.gespeichert : "") });
      if (r.ok) {
        danach?.();
        router.refresh();
      }
    });

  const kiHolen = async () => {
    setKiLaeuft(true);
    setMeldung(null);
    try {
      const r = await kiVorschlagAktion(fach.slug);
      if (r.ok) {
        setVorschlaege(r.vorschlaege);
        if (!r.vorschlaege.length) setMeldung({ ok: true, text: t.kiLeer });
      } else setMeldung({ ok: false, text: r.text });
    } catch {
      setMeldung({ ok: false, text: "Die KI ist gerade nicht erreichbar. Bitte versuch es gleich nochmal." });
    } finally {
      setKiLaeuft(false);
    }
  };

  const titel = (id: string) => nachId.get(id)?.titel ?? id;
  const ohneVorschlag = (v: Kante) => setVorschlaege((alt) => alt.filter((x) => !(x.themaId === v.themaId && x.brauchtId === v.brauchtId)));

  const netz = (art: "quer" | "hoch", p: Plan) => (
    <svg
      className={`karte-svg karte-${art}`}
      viewBox={`0 0 ${p.breite} ${p.hoehe}`}
      // quer: passt sich der Breite an (höchstens natürliche Größe, mindestens 80 % – sonst waagrecht scrollen)
      style={art === "quer" ? { width: "100%", maxWidth: p.breite, minWidth: Math.round(p.breite * 0.8) } : undefined}
      role="group"
      aria-label={t.karteLabel(fach.name)}
      data-art={art}
    >
      <defs>
        <marker id={`kp-${art}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="karte-spitze" />
        </marker>
        <marker id={`kp-${art}-ki`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="karte-spitze ki" />
        </marker>
      </defs>
      {kanten.map((k) => {
        const von = p.plaetze.get(k.brauchtId), zu = p.plaetze.get(k.themaId);
        if (!von || !zu) return null;
        const hervor = gewaehlt === k.themaId || gewaehlt === k.brauchtId;
        return (
          <path
            key={`${k.brauchtId}>${k.themaId}`}
            d={pfeilPfad(von, zu, art)}
            className={`karte-kante${hervor ? " hervor" : ""}`}
            markerEnd={`url(#kp-${art})`}
            data-kante={`${k.themaId}<${k.brauchtId}`}
          />
        );
      })}
      {vorschlaege.map((k) => {
        const von = p.plaetze.get(k.brauchtId), zu = p.plaetze.get(k.themaId);
        if (!von || !zu) return null;
        return <path key={`ki-${k.brauchtId}>${k.themaId}`} d={pfeilPfad(von, zu, art)} className="karte-kante ki" markerEnd={`url(#kp-${art}-ki)`} data-vorschlag={`${k.themaId}<${k.brauchtId}`} />;
      })}
      {themen.map((th) => {
        const pl = p.plaetze.get(th.id);
        if (!pl) return null;
        const z = zeilen(th.titel, art === "quer" ? 17 : 15);
        const st = mitStand ? th.stufe : "neu";
        return (
          <g
            key={th.id}
            className={`karte-knoten stufe-${st}${gewaehlt === th.id ? " aktiv" : ""}${naechstes === th.id ? " naechstes" : ""}`}
            transform={`translate(${pl.x} ${pl.y})`}
            tabIndex={0}
            role="button"
            aria-pressed={gewaehlt === th.id}
            aria-label={t.knotenLabel(th.titel, t.stufe[st], mitStand ? th.stand : 0, mitStand ? th.fehlerOffen : 0)}
            data-thema={th.id}
            data-stufe={st}
            onClick={() => setGewaehlt((g) => (g === th.id ? null : th.id))}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setGewaehlt((g) => (g === th.id ? null : th.id));
              }
            }}
          >
            <rect width={pl.b} height={pl.h} rx={14} className="karte-flaeche-knoten" />
            <circle cx={24} cy={pl.h / 2} r={12} className="karte-ring-grund" />
            {mitStand && th.stand > 0 && (
              <circle
                cx={24}
                cy={pl.h / 2}
                r={12}
                className="karte-ring"
                strokeDasharray={`${(RING * th.stand) / 100} ${RING}`}
                transform={`rotate(-90 24 ${pl.h / 2})`}
              />
            )}
            {mitStand && th.stufe === "sitzt" && <path d={`M18 ${pl.h / 2} l4 4 l8 -8`} className="karte-haken" />}
            <text x={44} y={pl.h / 2 + (z.length === 1 ? 5 : -3)} className="karte-titel">
              {z.map((zeile, i) => (
                <tspan key={i} x={44} dy={i === 0 ? 0 : 17}>
                  {zeile}
                </tspan>
              ))}
            </text>
            {mitStand && th.fehlerOffen > 0 && <circle cx={pl.b - 11} cy={11} r={6} className="karte-fehlerpunkt" data-fehler-offen={th.fehlerOffen} />}
          </g>
        );
      })}
    </svg>
  );

  const g = gewaehlt ? nachId.get(gewaehlt) : null;
  const vorher = g ? kanten.filter((k) => k.themaId === g.id) : [];
  const danach = g ? kanten.filter((k) => k.brauchtId === g.id) : [];
  const zeile = (id: string, extra?: React.ReactNode) => {
    const x = nachId.get(id);
    if (!x) return null;
    const st = mitStand ? x.stufe : "neu";
    return (
      <li key={id} className="karte-zeile">
        <button type="button" className="karte-zeile-knopf" onClick={() => setGewaehlt(id)}>
          <span className={`karte-punkt stufe-${st}`} aria-hidden />
          <span className="karte-zeile-titel">{x.titel}</span>
          {mitStand && <span className="leise klein mono">{t.stufe[st]} · {x.stand} %</span>}
        </button>
        {extra}
      </li>
    );
  };

  return (
    <div className="stapel karte" style={{ gap: 16 }}>
      {mitStand && themen.length > 0 && (
        <section className="panel karte-naechstes" aria-live="polite" data-test="als-naechstes">
          {naechstes ? (
            <p>
              <b>{t.alsNaechstes}</b>{" "}
              <button type="button" className="karte-link-knopf" onClick={() => setGewaehlt(naechstes)}>
                {titel(naechstes)}
              </button>
            </p>
          ) : (
            <p>{t.allesSitzt}</p>
          )}
          {naechstes && (
            <Link href={`/${fach.slug}/${nachId.get(naechstes)!.slug}`} className="knopf lime klein">
              {t.ansehen}
            </Link>
          )}
        </section>
      )}

      {kannBearbeiten && (
        <div className="reihe karte-werkzeuge">
          <button type="button" className={`knopf klein ${bearbeiten ? "lime" : "hell"}`} aria-pressed={bearbeiten} onClick={() => setBearbeiten((b) => !b)} data-test="bearbeiten">
            {bearbeiten ? t.fertig : t.bearbeiten}
          </button>
          {bearbeiten && (
            <button type="button" className="knopf klein geist" disabled={kiLaeuft} onClick={kiHolen} data-test="ki-vorschlag">
              {kiLaeuft ? t.kiDenkt : t.kiVorschlag}
            </button>
          )}
          {bearbeiten && <span className="leise klein">{t.bearbeitenHinweis}</span>}
        </div>
      )}
      {meldung && meldung.text && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"}`} role="status" data-test="karte-meldung" data-nr={meldung.nr}>
          {meldung.text}
        </p>
      )}

      {vorschlaege.length > 0 && (
        <section className="panel karte-vorschlaege" aria-label={t.kiTitel}>
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2 className="kicker">{t.kiTitel}</h2>
            <button type="button" className="knopf klein lime" disabled={laeuft} onClick={() => aktion(() => vorschlaegeUebernehmen(vorschlaege.map(({ themaId, brauchtId }) => ({ themaId, brauchtId }))), () => setVorschlaege([]))}>
              {t.alleUebernehmen}
            </button>
          </div>
          <ul className="karte-liste">
            {vorschlaege.map((v) => (
              <li key={`${v.themaId}<${v.brauchtId}`} className="karte-vorschlag" data-vorschlag-zeile={`${v.themaId}<${v.brauchtId}`}>
                <span>
                  <b>{titel(v.themaId)}</b> {t.braucht} <b>{titel(v.brauchtId)}</b>
                  {v.grund && <span className="leise klein"> – {v.grund}</span>}
                </span>
                <span className="reihe" style={{ gap: 6 }}>
                  <button type="button" className="knopf klein hell" disabled={laeuft} onClick={() => aktion(() => voraussetzungSetzen(v.themaId, v.brauchtId, "ki"), () => ohneVorschlag(v))}>
                    {t.uebernehmen}
                  </button>
                  <button type="button" className="knopf klein geist" onClick={() => ohneVorschlag(v)}>
                    {t.verwerfen}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={`karte-flaeche${g ? " mit-blatt" : ""}`}>
        <div className="karte-buehne">
          {zeigeNetz ? (
            <>
              <div className="karte-scroll">{netz("quer", plaene.quer)}</div>
              {netz("hoch", plaene.hoch)}
            </>
          ) : (
            <div className="stapel" style={{ gap: 12 }}>
              <p className="leise" data-test="ohne-kanten">
                {t.leerHinweis}
              </p>
              {kannBearbeiten && (
                <div>
                  <button type="button" className="knopf klein lime" onClick={() => setBearbeiten(true)}>
                    {t.festlegen}
                  </button>
                </div>
              )}
              <ul className="karte-raster">
                {themen.map((th) => {
                  const st = mitStand ? th.stufe : "neu";
                  return (
                    <li key={th.id}>
                      <button type="button" className={`karte-kachel stufe-${st}${gewaehlt === th.id ? " aktiv" : ""}`} onClick={() => setGewaehlt(th.id)} data-thema={th.id} data-stufe={st}>
                        <span className={`karte-punkt stufe-${st}`} aria-hidden />
                        <b>{th.titel}</b>
                        {mitStand && (
                          <span className="leise klein mono">
                            {t.stufe[st]} · {th.stand} %
                          </span>
                        )}
                        {mitStand && th.fehlerOffen > 0 && <span className="karte-fehlerpunkt-html" title={t.offeneFehler(th.fehlerOffen)} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <ul className="karte-legende" aria-label={t.legende}>
            {(["neu", "angeschaut", "geuebt", "sitzt"] as Stufe[]).map((s) => (
              <li key={s}>
                <span className={`karte-punkt stufe-${s}`} aria-hidden /> {t.stufe[s]}
              </li>
            ))}
            <li>
              <span className="karte-fehlerpunkt-html" aria-hidden /> {t.fehlerOffen}
            </li>
            {vorschlaege.length > 0 && (
              <li>
                <span className="karte-strich-ki" aria-hidden /> {t.vorschlag}
              </li>
            )}
          </ul>
        </div>

        {g && (
          <aside className="panel karte-blatt" role="dialog" aria-modal="false" aria-labelledby="karte-blatt-titel" data-test="seitenblatt">
            <div className="karte-blatt-kopf">
              <div className="stapel" style={{ gap: 4 }}>
                <h2 id="karte-blatt-titel">{g.titel}</h2>
                {mitStand && <span className={`karte-stufe stufe-${g.stufe}`}>{t.stufe[g.stufe]}</span>}
              </div>
              <button type="button" className="knopf klein geist" onClick={() => setGewaehlt(null)} aria-label={t.schliessen}>
                ✕
              </button>
            </div>
            {g.beschreibung && <p className="leise klein">{g.beschreibung}</p>}
            {mitStand && (
              <div className="stapel" style={{ gap: 6 }}>
                <div className="reihe" style={{ justifyContent: "space-between" }}>
                  <b>{t.deinStand}</b>
                  <span className="mono">{g.stand} %</span>
                </div>
                <span className={`karte-balken stufe-${g.stufe}`} aria-hidden>
                  <i style={{ width: `${g.stand}%` }} />
                </span>
                <p className="leise klein">
                  {[t.angeschautMal(g.aufrufe), g.quote !== null ? t.besteUebung(Math.round(g.quote * 100)) : null, g.erklaert !== null ? t.erklaert(g.erklaert) : null, g.fehlerOffen ? t.offeneFehler(g.fehlerOffen) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}

            <section className="stapel" style={{ gap: 6 }} data-test="vorher">
              <h3>{t.brauchstVorher}</h3>
              {vorher.length === 0 ? (
                <p className="leise klein">{t.keineVoraussetzung}</p>
              ) : (
                <ul className="karte-liste">
                  {vorher.map((k) =>
                    zeile(
                      k.brauchtId,
                      <>
                        {k.herkunft === "ki" && bearbeiten && <span className="abz leise">{t.vonKi}</span>}
                        {bearbeiten && darf.has(g.id) && (
                          <button type="button" className="knopf klein warn" disabled={laeuft} aria-label={t.entfernen(titel(k.brauchtId))} onClick={() => aktion(() => voraussetzungEntfernen(g.id, k.brauchtId))}>
                            ✕
                          </button>
                        )}
                      </>,
                    ),
                  )}
                </ul>
              )}
              {bearbeiten &&
                (darf.has(g.id) ? (
                  <form
                    className="reihe karte-dazu"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (neueVoraussetzung) aktion(() => voraussetzungSetzen(g.id, neueVoraussetzung, "hand"), () => setNeueVoraussetzung(""));
                    }}
                  >
                    <label className="sr-only" htmlFor="karte-neu">
                      {t.hinzufuegen}
                    </label>
                    <Auswahl id="karte-neu" value={neueVoraussetzung} onChange={(e) => setNeueVoraussetzung(e.target.value)} name="voraussetzung">
                      <option value="">{t.waehlen}</option>
                      {themen
                        .filter((x) => x.id !== g.id && !vorher.some((k) => k.brauchtId === x.id))
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.titel}
                          </option>
                        ))}
                    </Auswahl>
                    <button type="submit" className="knopf klein lime" disabled={laeuft || !neueVoraussetzung}>
                      {t.dazu}
                    </button>
                  </form>
                ) : (
                  <p className="leise klein">{t.nichtDeins}</p>
                ))}
            </section>

            {danach.length > 0 && (
              <section className="stapel" style={{ gap: 6 }}>
                <h3>{t.bautAuf}</h3>
                <ul className="karte-liste">{danach.map((k) => zeile(k.themaId))}</ul>
              </section>
            )}

            <div className="reihe karte-links" style={{ gap: 8 }} data-test="blatt-links">
              <Link href={`/${fach.slug}/${g.slug}`} className="knopf klein lime">
                {t.zumThema}
              </Link>
              {links.uebungen && (
                <Link href={`/uebungen/neu?fach=${fach.slug}&thema=${g.slug}`} className="knopf klein hell">
                  {t.ueben}
                </Link>
              )}
              {links.erklaeren && (
                <Link href={`/uebungen/erklaeren?thema=${encodeURIComponent(g.id)}`} className="knopf klein hell">
                  {t.erklaeren}
                </Link>
              )}
              {links.fehlerheft && (
                <Link href={`/uebungen/fehlerheft?fach=${fach.slug}`} className="knopf klein geist">
                  {t.fehlerheft}
                </Link>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
