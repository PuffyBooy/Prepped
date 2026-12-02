"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Antwort } from "@/components/oeffentlich/Fragen";
import { MarkHaken } from "@/components/oeffentlich/Symbole";
import { antwortText, type FragenGruppe } from "@/lib/faq";

const norm = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** FAQ mit Suchfeld („/“ springt hinein), Themen-Chips und Themenliste links. Ohne JavaScript stehen alle Fragen da. */
export default function FaqListe({ gruppen }: { gruppen: FragenGruppe[] }) {
  const [q, setQ] = useState("");
  const [kat, setKat] = useState("alle");
  const [sichtbar, setSichtbar] = useState(gruppen[0]?.kat ?? "");
  const feld = useRef<HTMLInputElement>(null);
  const alle = gruppen.reduce((n, g) => n + g.fragen.length, 0);

  const treffer = useMemo(() => {
    const t = norm(q.trim());
    return gruppen.map((g) => ({
      ...g,
      fragen: g.fragen.filter((f) => (kat === "alle" || g.kat === kat) && (!t || norm(f.f + " " + antwortText(f.a)).includes(t))),
    }));
  }, [gruppen, q, kat]);
  const anzahl = treffer.reduce((n, g) => n + g.fragen.length, 0);

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== feld.current && !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        feld.current?.focus();
      }
    };
    document.addEventListener("keydown", taste);
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setSichtbar((e.target as HTMLElement).dataset.kat ?? "")),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    document.querySelectorAll(".o-fq-gruppe").forEach((g) => io.observe(g));
    return () => {
      document.removeEventListener("keydown", taste);
      io.disconnect();
    };
  }, []);

  return (
    <>
      <section className="o-seitenheld o-mitte" aria-labelledby="titel">
        <div className="o-innen">
          <nav className="o-pfad" aria-label="Pfad">
            <Link href="/">prepped</Link>
            <span>/</span>
            <span>FAQ</span>
          </nav>
          <span className="o-etikett">
            <span className="o-punkt" />
            {alle} Antworten
          </span>
          <h1 id="titel">
            {"Fragen? "}
            <span className="o-mark">
              Abgehakt.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-unter">Für dich, für deine Eltern und für deine Schule. Tipp ein Stichwort oder wähl ein Thema.</p>
          <form className="o-suche-gross o-fq-suche" role="search" onSubmit={(e) => e.preventDefault()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <label className="o-nur-sr" htmlFor="fq-q">
              Fragen durchsuchen
            </label>
            <input ref={feld} id="fq-q" type="search" placeholder="z. B. gratis, Daten, Matura" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
            <kbd>/</kbd>
          </form>
          <div className="o-chips o-fq-chips" role="group" aria-label="Kategorien">
            {[{ kat: "alle", titel: "Alle", n: alle }, ...gruppen.map((g) => ({ kat: g.kat, titel: g.titel, n: g.fragen.length }))].map((c) => (
              <button key={c.kat} className="o-chip-f" type="button" aria-pressed={kat === c.kat} onClick={() => setKat(c.kat)}>
                {c.titel} <small>{c.n}</small>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="o-abschnitt o-eng" aria-label="Fragen und Antworten">
        <div className="o-innen o-fq-raster">
          <aside className="o-fq-seite">
            <span className="o-klabel">Themen</span>
            <nav className="o-fq-nav" aria-label="Themen">
              {gruppen.map((g) => (
                <a key={g.id} href={`#${g.id}`} className={sichtbar === g.kat ? "o-an" : undefined}>
                  <span>{g.titel}</span>
                  <small>{g.fragen.length}</small>
                </a>
              ))}
            </nav>
            <div className="o-fq-hilfe">
              <b>Wie geht das genau?</b>
              <p>Schritt-für-Schritt-Anleitungen findest du im Hilfe-Center.</p>
              <Link className="o-knopf o-klein o-hell" href="/hilfe">
                Zur Hilfe
              </Link>
            </div>
          </aside>
          <div className="o-fq-liste">
            {treffer.map((g, gi) =>
              g.fragen.length === 0 ? null : (
                <section key={g.id} className="o-fq-gruppe" id={g.id} data-kat={g.kat} aria-labelledby={`g-${g.id}`}>
                  <h2 id={`g-${g.id}`}>
                    <span className="o-fq-nr">{String(gi + 1).padStart(2, "0")}</span>
                    {g.titel}
                  </h2>
                  <div className="o-faq">
                    {g.fragen.map((f, i) => (
                      <details key={f.f} open={(gi === 0 && i === 0) || q.trim() !== ""}>
                        <summary>{f.f}</summary>
                        <p>
                          <Antwort a={f.a} />
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              ),
            )}
            {anzahl === 0 && (
              <p className="o-fq-leer">
                Dazu haben wir noch keine Antwort. <a href="#frage">Schreib uns</a>, wir ergänzen sie.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
