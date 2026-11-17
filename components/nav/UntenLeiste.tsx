"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Abmelden from "@/components/Abmelden";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import NavSymbol, { type SymbolName } from "@/components/nav/Symbol";

type Ziel = { href: string; text: string; kurz?: string; symbol: SymbolName; zahl?: number; rest?: boolean };
type Konto = { name: string; benutzername: string; rolle: string };

/** Passt `href` zur Seite? „/“ nur genau, sonst auch Unterseiten. */
const passt = (pfad: string, href: string) => (href === "/" ? pfad === "/" : pfad === href || pfad.startsWith(href + "/"));

/** Der längste passende Eintrag gewinnt – so ist bei /unterricht/stoff nur „Stoff“ markiert, nicht auch „Kurse“. */
function besterTreffer(pfad: string, hrefs: string[]) {
  return hrefs.filter((h) => passt(pfad, h)).sort((a, b) => b.length - a.length)[0];
}

function Kachel({ z, zu }: { z: Ziel; zu: () => void }) {
  return (
    <Link href={z.href} onClick={zu} className="blatt-kachel" title={z.text}>
      <NavSymbol name={z.symbol} />
      <span>{z.kurz ?? z.text}</span>
    </Link>
  );
}

/**
 * Am Handy: Leiste unten mit den vier wichtigsten Zielen und „Mehr“.
 * „Mehr“ öffnet ein Blatt von unten mit dem Rest, beim Admin den Admin-Bereichen, Hell/Dunkel, Konto und Abmelden.
 * Schließen: ×, Tippen daneben, Esc, nach unten wischen oder Seitenwechsel.
 */
export default function UntenLeiste({ ziele, mehr, admin, konto }: { ziele: Ziel[]; mehr: Ziel[]; admin: Ziel[]; konto: Konto }) {
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  const [zug, setZug] = useState(0);
  const start = useRef<number | null>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const schliessenKnopf = useRef<HTMLButtonElement>(null);

  const zu = useCallback(() => {
    setOffen(false);
    setZug(0);
  }, []);

  // beim Seitenwechsel schließen
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Blatt soll nach dem Navigieren zu sein
  useEffect(() => zu(), [pfad, zu]);

  // offen: Esc schließt, Seite dahinter scrollt nicht mit, Fokus ins Blatt (und danach zurück auf „Mehr“)
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => e.key === "Escape" && zu();
    document.addEventListener("keydown", taste);
    const vorher = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    schliessenKnopf.current?.focus();
    const zurueck = knopf.current;
    return () => {
      document.removeEventListener("keydown", taste);
      document.documentElement.style.overflow = vorher;
      zurueck?.focus({ preventScroll: true });
    };
  }, [offen, zu]);

  const extra = [...admin, ...mehr, { href: "/konto", text: "Konto", symbol: "konto" as const }];
  const treffer = besterTreffer(pfad, [...ziele.map((z) => z.href), ...extra.map((z) => z.href)]);
  const imMehr = !!treffer && !ziele.some((z) => z.href === treffer);
  const aktiv = (z: Ziel) => (treffer ? z.href === treffer : !!z.rest && pfad !== "/");

  return (
    <>
      {offen && (
        <div className="unten-blatt-hintergrund" onClick={zu}>
          <div
            className="unten-blatt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unten-blatt-titel"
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
              <h2 id="unten-blatt-titel">Mehr</h2>
              <button type="button" ref={schliessenKnopf} className="blatt-zu" aria-label="Schließen" onClick={zu}>
                <NavSymbol name="schliessen" groesse={20} />
              </button>
            </div>

            {admin.length > 0 && (
              <section className="blatt-gruppe" aria-label="Admin">
                <p className="blatt-gruppe-name">Admin</p>
                <div className="blatt-raster">
                  {admin.map((z) => (
                    <Kachel key={z.href} z={z} zu={zu} />
                  ))}
                </div>
              </section>
            )}

            <section className="blatt-gruppe" aria-label="Weitere Seiten">
              {admin.length > 0 && <p className="blatt-gruppe-name">Unterricht</p>}
              <div className="blatt-raster">
                {mehr.map((z) => (
                  <Kachel key={z.href} z={z} zu={zu} />
                ))}
              </div>
            </section>

            <section className="blatt-konto" aria-label="Konto">
              <div className="blatt-person">
                <span className="blatt-avatar" aria-hidden>
                  {konto.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="blatt-person-text">
                  <b>{konto.name}</b>
                  <small>
                    {konto.benutzername} · {konto.rolle}
                  </small>
                </span>
                <Link href="/konto" onClick={zu} className="knopf geist klein">
                  Konto
                </Link>
              </div>
              <div className="blatt-zeile">
                <span>Darstellung</span>
                <FarbmodusWahl />
              </div>
              <div className="blatt-abmelden">
                <Abmelden />
              </div>
            </section>
          </div>
        </div>
      )}
      <nav className="unten-leiste" aria-label="Hauptmenü">
        <div className="unten-leiste-innen">
          {ziele.map((z) => (
            <Link key={z.href} href={z.href} aria-current={!offen && aktiv(z) ? "page" : undefined} aria-label={z.zahl ? `${z.text}, ${z.zahl} neu` : z.text}>
              <span className="unten-symbol">
                <NavSymbol name={z.symbol} />
                {z.zahl ? <b className="zaehler">{z.zahl}</b> : null}
              </span>
              <span className="unten-text">{z.kurz ?? z.text}</span>
            </Link>
          ))}
          <button
            type="button"
            ref={knopf}
            onClick={() => (offen ? zu() : setOffen(true))}
            aria-expanded={offen}
            aria-haspopup="dialog"
            className={imMehr ? "hier" : undefined}
          >
            <span className="unten-symbol">
              <NavSymbol name={offen ? "schliessen" : "mehr"} />
            </span>
            <span className="unten-text">Mehr</span>
          </button>
        </div>
      </nav>
    </>
  );
}
