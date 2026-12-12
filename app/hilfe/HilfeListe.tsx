"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MarkHaken, Pfeil } from "@/components/oeffentlich/Symbole";
import type { HilfeArtikel, HilfeGruppe } from "@/lib/hilfe";
import type { HilfeThema } from "@/lib/hilfe-themen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

const klein = (t: string) => t.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "");

type Thema = HilfeThema & { liste: HilfeArtikel[] };

/** „1 Min.“ – grob nach Wörtern */
function lesezeit(a: HilfeArtikel, minuten: (n: number) => string) {
  const woerter = [a.kurz, ...a.schritte].join(" ").split(/\s+/).length;
  return minuten(Math.max(1, Math.round(woerter / 180)));
}

function Symbol({ pfade }: { pfade: string[] }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {pfade.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** Eine Anleitung als Karte (Vorlage: o-ar-karte). mitId = Sprungziel /hilfe#<id> */
export function AnleitungKarte({ a, thema, gruppeName, mitId = true }: { a: HilfeArtikel; thema: string; gruppeName: string; mitId?: boolean }) {
  const t = TEXTE[useSprache()].liste;
  const tags = (a.stichworte ?? "").split(/\s+/).filter(Boolean).slice(0, 4);
  return (
    <article className="o-ar-karte" id={mitId ? a.id : undefined} aria-labelledby={mitId ? `${a.id}-t` : undefined}>
      <div className="o-ar-kopf">
        <span className="o-klabel">
          {gruppeName} · {thema}
        </span>
        <span className="o-ar-zeit">{lesezeit(a, t.minuten)}</span>
      </div>
      <h3 id={mitId ? `${a.id}-t` : undefined}>{a.titel}</h3>
      <p className="o-ar-kurz">{a.kurz}</p>
      <ol className="o-ar-schritte">
        {a.schritte.map((s, i) => (
          <li key={i}>
            <span>{i + 1}</span>
            <p>{s}</p>
          </li>
        ))}
      </ol>
      {(a.link || tags.length > 0) && (
        <div className="o-ar-fuss">
          {a.link && (
            <Link className="o-knopf o-klein" href={a.link.href}>
              {a.link.text} <Pfeil />
            </Link>
          )}
          {tags.length > 0 && (
            <span className="o-ar-tags">
              {tags.map((t) => (
                <i key={t}>{t}</i>
              ))}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

/** Eine Anleitung in der Liste: zugeklappt Titel und Kurztext, aufgeklappt die Schritte (Sprungziel #id) */
function AnleitungZeile({ a, offen, umschalten }: { a: HilfeArtikel; offen: boolean; umschalten: (auf: boolean) => void }) {
  const t = TEXTE[useSprache()].liste;
  return (
    <details
      className="o-ar-zeile hilfe-karte"
      id={a.id}
      open={offen}
      onToggle={(e) => {
        const auf = (e.currentTarget as HTMLDetailsElement).open;
        if (auf !== offen) umschalten(auf);
      }}
    >
      <summary>
        <h3>{a.titel}</h3>
        <span className="o-ar-kurz">{a.kurz}</span>
      </summary>
      <ol className="o-ar-schritte">
        {a.schritte.map((t, i) => (
          <li key={i}>
            <span>{i + 1}</span>
            <p>{t}</p>
          </li>
        ))}
      </ol>
      {a.link && (
        <div className="o-ar-fuss">
          <Link className="o-knopf o-klein" href={a.link.href}>
            {a.link.text} <Pfeil />
          </Link>
          <span className="o-ar-zeit">{lesezeit(a, t.minuten)}</span>
        </div>
      )}
    </details>
  );
}

/**
 * Hilfe (Etappe 6, Vorlage hilfe): Suche (Taste „/“), Reiter Schüler:innen/Lehrkräfte, Themen-Karten und alle Anleitungen
 * aus lib/hilfe.ts als Karten mit Sprungziel (#id). Springt ein Link in den anderen Reiter, wechselt der Reiter mit.
 */
export default function HilfeListe({
  themen,
  gruppen,
  demo,
  oft,
}: {
  themen: Thema[];
  gruppen: { id: HilfeGruppe; name: string }[];
  demo: boolean;
  oft: { text: string; id: string }[];
}) {
  const t = TEXTE[useSprache()].liste;
  const [suche, setSuche] = useState("");
  const [reiter, setReiter] = useState<HilfeGruppe>(gruppen[0]?.id ?? "schueler");
  const [offen, setOffen] = useState<Set<string>>(() => new Set());
  const feld = useRef<HTMLInputElement>(null);
  const gruppeVon = useMemo(() => new Map(themen.flatMap((t) => t.liste.map((a) => [a.id, t.gruppe] as const))), [themen]);
  const gruppeName = (g: HilfeGruppe) => gruppen.find((x) => x.id === g)?.name ?? "";

  // Sprung zu einer Anleitung im anderen Reiter: Reiter umschalten, dann hinscrollen
  useEffect(() => {
    const folgen = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const g = gruppeVon.get(id) ?? themen.find((t) => `thema-${t.id}` === id)?.gruppe;
      if (!g) return;
      setSuche("");
      setReiter(g);
      if (gruppeVon.has(id)) setOffen((o) => new Set(o).add(id));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    folgen();
    window.addEventListener("hashchange", folgen);
    return () => window.removeEventListener("hashchange", folgen);
  }, [gruppeVon, themen]);

  // „/“ springt ins Suchfeld
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const ziel = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || ziel?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      feld.current?.focus();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, []);

  const woerter = klein(suche).split(/\s+/).filter(Boolean);
  const passt = (a: HilfeArtikel) => {
    const text = klein([a.titel, a.kurz, a.stichworte ?? "", ...a.schritte].join(" "));
    return woerter.every((w) => text.includes(w));
  };
  const sucht = woerter.length > 0;
  const sichtbar = sucht
    ? themen.map((t) => ({ ...t, liste: t.liste.filter(passt) })).filter((t) => t.liste.length)
    : themen.filter((t) => t.gruppe === reiter);
  const anzahl = sichtbar.reduce((n, t) => n + t.liste.length, 0);

  return (
    <>
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label={t.pfad}>
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>{t.hilfe}</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {t.ohneAnmeldung}
          </span>
          <h1 id="titel">
            {t.wieGeht}
            <span className="o-mark">
              {t.das}
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">{t.unter}</p>
          <form className="o-suche-gross o-hi-suche" role="search" onSubmit={(e) => e.preventDefault()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <label className="o-nur-sr" htmlFor="hilfe-suche">
              {t.durchsuchen}
            </label>
            <input
              ref={feld}
              id="hilfe-suche"
              type="search"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
              placeholder={t.platzhalter}
              autoComplete="off"
            />
            <kbd>/</kbd>
          </form>
          {oft.length > 0 && (
            <p className="o-hi-oft">
              <span>{t.oftGesucht}</span>
              {oft.map((o) => (
                <a key={o.id} href={`#${o.id}`}>
                  {o.text}
                </a>
              ))}
            </p>
          )}
        </div>
      </section>

      <section className="o-abschnitt o-eng" id="themen" aria-labelledby="t-themen">
        <div className="o-innen">
          <div className="o-hi-leiste">
            <h2 id="t-themen">{t.themen}</h2>
            {gruppen.length > 1 && (
              <div className="o-hi-rolle" role="tablist" aria-label={t.ansicht}>
                {gruppen.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={!sucht && reiter === g.id}
                    onClick={() => {
                      setSuche("");
                      setReiter(g.id);
                    }}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!sucht ? (
            <div className="o-hk-raster">
              {sichtbar.map((th) => (
                <article key={th.id} className="o-hk">
                  <div className="o-hk-kopf">
                    <span className="o-hk-icon">
                      <Symbol pfade={th.symbol} />
                    </span>
                    <span className="o-hk-zahl">{th.liste.length}</span>
                  </div>
                  <h3>{th.titel}</h3>
                  <p>{th.unter}</p>
                  <ul>
                    {th.liste.slice(0, 3).map((a) => (
                      <li key={a.id}>
                        <a href={`#${a.id}`}>{a.titel}</a>
                      </li>
                    ))}
                  </ul>
                  <a className="o-hk-mehr" href={`#thema-${th.id}`}>
                    {th.liste.length === 1 ? t.zurAnleitung : t.alleAnleitungen(th.liste.length)}
                    <Pfeil />
                  </a>
                </article>
              ))}
              {demo && reiter === "lehrkraft" && (
                <Link className="o-hk o-hk-demo" href="/demo">
                  <span className="o-klabel">{t.ausprobieren}</span>
                  <h3>{t.selbstKlicken}</h3>
                  <p>{t.demoText}</p>
                  <span className="o-knopf o-klein">
                    {t.demoStarten}
                    <Pfeil />
                  </span>
                </Link>
              )}
            </div>
          ) : (
            <div className="o-hi-treffer">
              <p className="o-hi-treffer-kopf" role="status">
                <b className="o-hi-n">{anzahl}</b>
                {t.gefunden(anzahl)}
              </p>
              {anzahl > 0 ? (
                <ul className="o-hi-index">
                  {sichtbar.flatMap((t) =>
                    t.liste.map((a) => (
                      <li key={a.id}>
                        <a href={`#${a.id}`}>
                          <b>{a.titel}</b>
                          <span>{t.titel}</span>
                        </a>
                      </li>
                    )),
                  )}
                </ul>
              ) : (
                <p className="o-hi-leer">
                  {t.keine}
                  <Link href="/tutor">{t.tutor}</Link>
                  {t.oder}
                  <Link href="/kontakt">{t.schreibUns}</Link>.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {anzahl > 0 && (
        <section className="o-abschnitt o-eng o-hi-alle" id="anleitungen" aria-label={t.anleitungen}>
          <div className="o-innen">
            {sichtbar.map((t) => (
              <div key={t.id} className="o-hi-thema" id={`thema-${t.id}`}>
                <h2>{sucht && gruppen.length > 1 ? `${t.titel} · ${gruppeName(t.gruppe)}` : t.titel}</h2>
                <div className="o-hi-karten">
                  {t.liste.map((a) => (
                    <AnleitungZeile
                      key={a.id}
                      a={a}
                      offen={offen.has(a.id) || (sucht && anzahl <= 3)}
                      umschalten={(auf) =>
                        setOffen((o) => {
                          const n = new Set(o);
                          if (auf) n.add(a.id);
                          else n.delete(a.id);
                          return n;
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
