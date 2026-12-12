"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import NavSymbol from "@/components/nav/Symbol";
import { passt } from "@/components/nav/NavMenue";
import { useSprache } from "@/components/SprachKontext";
import { NAV_TEXTE } from "./texte";
import { menueHrefs, type NavEintrag, type NavPunkt } from "@/lib/navigation";

/** Der längste passende Eintrag gewinnt – so ist bei /unterricht/stoff nur „Stoff“ markiert, nicht auch „Unterricht“. */
function besterTreffer(pfad: string, hrefs: string[]) {
  return hrefs.filter((h) => passt(pfad, h)).sort((a, b) => b.split("#")[0].length - a.split("#")[0].length)[0];
}

function Kachel({ e, zu }: { e: NavEintrag; zu: () => void }) {
  return (
    <Link href={e.href} onClick={zu} className="blatt-kachel" title={e.text}>
      <span className="blatt-symbol">
        <NavSymbol name={e.symbol} />
        {e.zahl ? <b className="zaehler">{e.zahl}</b> : null}
      </span>
      <span>{e.kurz ?? e.text}</span>
    </Link>
  );
}

/**
 * Am Handy: Leiste unten (lib/navigation.ts). Schüler: Heute · Lernen · (+) · Gruppen · Tutor;
 * Lehrkräfte: Unterricht · Stoff · Abgaben · Tutor (· Admin). Menüpunkte öffnen ein Blatt von unten mit ihren Zielen.
 * Schließen: ×, Tippen daneben, Esc, nach unten wischen oder Seitenwechsel. Konto, Hilfe und Abmelden: oben rechts.
 */
export default function UntenLeiste({ punkte }: { punkte: NavPunkt[] }) {
  const pfad = usePathname();
  const t = NAV_TEXTE[useSprache()];
  const [offen, setOffen] = useState<string | null>(null);
  const [zug, setZug] = useState(0);
  const start = useRef<number | null>(null);
  const knoepfe = useRef<Record<string, HTMLButtonElement | null>>({});
  const schliessenKnopf = useRef<HTMLButtonElement>(null);

  const zu = useCallback(() => {
    setOffen(null);
    setZug(0);
  }, []);

  // beim Seitenwechsel schließen
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Blatt soll nach dem Navigieren zu sein
  useEffect(() => zu(), [pfad, zu]);

  // offen: Esc schließt, Seite dahinter scrollt nicht mit, Fokus ins Blatt (und danach zurück auf den Knopf)
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => e.key === "Escape" && zu();
    document.addEventListener("keydown", taste);
    const vorher = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    schliessenKnopf.current?.focus();
    const zurueck = knoepfe.current[offen];
    return () => {
      document.removeEventListener("keydown", taste);
      document.documentElement.style.overflow = vorher;
      zurueck?.focus({ preventScroll: true });
    };
  }, [offen, zu]);

  const treffer = besterTreffer(pfad, punkte.flatMap(menueHrefs));
  const aktiv = (p: NavPunkt) => !!treffer && menueHrefs(p).includes(treffer);
  const blatt = punkte.find((p) => p.id === offen);

  return (
    <>
      {blatt?.art === "menue" && (
        <div className="unten-blatt-hintergrund" onClick={zu}>
          <div
            className="unten-blatt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unten-blatt-titel"
            data-blatt={blatt.id}
            onClick={(e) => e.stopPropagation()}
            style={zug ? { transform: `translateY(${zug}px)`, transition: "none" } : undefined}
          >
            <div
              className="blatt-kopf"
              onTouchStart={(e) => (start.current = e.touches[0].clientY)}
              onTouchMove={(e) => start.current !== null && setZug(Math.max(0, e.touches[0].clientY - start.current))}
              onTouchEnd={() => {
                start.current = null;
                if (zug > 70) zu();
                else setZug(0);
              }}
            >
              <span className="blatt-griff" aria-hidden />
              <h2 id="unten-blatt-titel">{blatt.text}</h2>
              <button type="button" ref={schliessenKnopf} className="blatt-zu" aria-label={t.schliessen} onClick={zu}>
                <NavSymbol name="schliessen" groesse={20} />
              </button>
            </div>
            {blatt.abschnitte.map((a, i) => (
              <section key={i} className="blatt-gruppe" aria-label={a.titel ?? blatt.text}>
                {a.titel && <p className="blatt-gruppe-name">{a.titel}</p>}
                <div className="blatt-raster">
                  {a.eintraege.map((e) => (
                    <Kachel key={e.href} e={e} zu={zu} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
      <nav className="unten-leiste" aria-label={t.hauptmenue}>
        <div className="unten-leiste-innen" style={{ gridTemplateColumns: `repeat(${punkte.length}, minmax(0, 1fr))` }}>
          {punkte.map((p) => {
            const inhalt = (
              <>
                <span className="unten-symbol">
                  <NavSymbol name={p.art === "menue" && offen === p.id ? "schliessen" : p.art === "hochladen" ? "plus" : p.symbol} />
                  {p.zahl ? <b className="zaehler">{p.zahl}</b> : null}
                </span>
                <span className="unten-text">{p.kurz ?? p.text}</span>
              </>
            );
            if (p.art === "menue")
              return (
                <button
                  key={p.id}
                  type="button"
                  data-menue={p.id}
                  ref={(el) => {
                    knoepfe.current[p.id] = el;
                  }}
                  onClick={() => (offen === p.id ? zu() : setOffen(p.id))}
                  aria-expanded={offen === p.id}
                  aria-haspopup="dialog"
                  aria-label={p.zahl ? t.mitOffen(p.text, p.zahl) : undefined}
                  className={!offen && aktiv(p) ? "hier" : undefined}
                >
                  {inhalt}
                </button>
              );
            return (
              <Link
                key={p.id}
                href={p.href}
                className={p.art === "hochladen" ? "unten-hochladen" : undefined}
                aria-current={!offen && aktiv(p) ? "page" : undefined}
                aria-label={p.zahl ? t.mitNeu(p.text, p.zahl) : p.text}
              >
                {inhalt}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
