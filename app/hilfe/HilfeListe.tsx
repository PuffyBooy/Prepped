"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { HilfeArtikel } from "@/lib/hilfe";

const klein = (t: string) => t.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Suchfeld und Liste der Anleitungen, gruppiert (Schüler:innen, Lehrkräfte, Admin) */
export default function HilfeListe({ artikel, gruppen }: { artikel: HilfeArtikel[]; gruppen: { id: string; name: string }[] }) {
  const [suche, setSuche] = useState("");
  const treffer = useMemo(() => {
    const woerter = klein(suche).split(/\s+/).filter(Boolean);
    if (!woerter.length) return artikel;
    return artikel.filter((a) => {
      const text = klein([a.titel, a.kurz, a.stichworte ?? "", ...a.schritte].join(" "));
      return woerter.every((w) => text.includes(w));
    });
  }, [suche, artikel]);

  return (
    <div className="stapel" style={{ gap: 18 }}>
      <div className="start-frage-feld hilfe-suche">
        <label htmlFor="hilfe-suche" className="sr-only">
          Hilfe durchsuchen
        </label>
        <input id="hilfe-suche" className="eingabe" type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen, z. B. „Passwort“, „Teams“, „Lernplan“ …" autoComplete="off" />
      </div>
      {treffer.length === 0 && (
        <p className="panel leise">
          Dazu gibt es noch keine Anleitung. Frag den <Link href="/tutor">Tutor</Link> – oder schreib dem Admin deiner Schule.
        </p>
      )}
      {gruppen.map((g) => {
        const liste = treffer.filter((a) => a.gruppe === g.id);
        if (!liste.length) return null;
        return (
          <section key={g.id} className="stapel" style={{ gap: 10 }} aria-label={g.name}>
            {gruppen.length > 1 && <h2 style={{ margin: 0 }}>{g.name}</h2>}
            <div className="hilfe-raster">
              {liste.map((a) => (
                <article key={a.id} id={a.id} className="hilfe-karte">
                  <h3>{a.titel}</h3>
                  <p className="leise">{a.kurz}</p>
                  <ol>
                    {a.schritte.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  {a.link && (
                    <Link href={a.link.href} className="klein">
                      {a.link.text} →
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
