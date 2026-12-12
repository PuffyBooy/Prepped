"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SuchGruppe } from "@/lib/admin-suche";
import { useSprache } from "@/components/SprachKontext";
import { suchGruppe, suchText, suchTitel, TEXTE } from "./texte";

/**
 * Etappe 3c: Suchfeld oben auf jeder Admin-Seite. „/“ springt hinein. Ab 2 Zeichen (entprellt) Live-Treffer über
 * /api/admin/suche, gruppiert (Personen, Schulen, Klassen, Kurse, Themen, Admin-Seiten). Pfeile wählen, Enter öffnet
 * den gewählten Treffer – ohne Auswahl geht Enter zur Ergebnisseite /admin/suche?q=… mit allen Treffern.
 */
export default function AdminSuche() {
  const router = useRouter();
  const pfad = usePathname();
  const sprache = useSprache();
  const tx = TEXTE[sprache].suche;
  const [text, setText] = useState("");
  const [ergebnis, setErgebnis] = useState<{ q: string; gruppen: SuchGruppe[] } | null>(null);
  const [offen, setOffen] = useState(false);
  const [auswahl, setAuswahl] = useState(-1);
  const feld = useRef<HTMLInputElement>(null);
  const rahmen = useRef<HTMLFormElement>(null);

  // „/“ (außerhalb von Eingabefeldern) setzt den Cursor ins Suchfeld
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const ziel = e.target as HTMLElement | null;
      if (ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" || ziel.tagName === "SELECT" || ziel.isContentEditable)) return;
      if (document.querySelector("dialog[open], .befehle")) return;
      e.preventDefault();
      feld.current?.focus();
      feld.current?.select();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, []);

  // Seitenwechsel: Liste zu
  const [letzterPfad, setLetzterPfad] = useState(pfad);
  if (letzterPfad !== pfad) {
    setLetzterPfad(pfad);
    setOffen(false);
    setAuswahl(-1);
  }

  // Klick außerhalb schließt die Liste
  useEffect(() => {
    if (!offen) return;
    const klick = (e: MouseEvent) => {
      if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("mousedown", klick);
    return () => document.removeEventListener("mousedown", klick);
  }, [offen]);

  // Live-Treffer, entprellt; ältere Anfragen werden abgebrochen
  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) return;
    const abbruch = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin/suche?q=${encodeURIComponent(q)}`, { signal: abbruch.signal });
        const j = (await r.json().catch(() => ({}))) as { gruppen?: SuchGruppe[] };
        setErgebnis({ q, gruppen: r.ok ? (j.gruppen ?? []) : [] });
        setAuswahl(-1);
      } catch {
        // abgebrochen oder offline – nichts tun
      }
    }, 220);
    return () => {
      clearTimeout(t);
      abbruch.abort();
    };
  }, [text]);

  const q = text.trim();
  // nur Treffer zur aktuellen Eingabe zeigen (sonst „Suche …“)
  const gruppen = ergebnis && ergebnis.q === q ? ergebnis.gruppen : null;
  const flach = (gruppen ?? []).flatMap((g) => g.eintraege);
  const alleHref = `/admin/suche?q=${encodeURIComponent(q)}`;
  const zeigen = offen && q.length >= 2;

  const gehe = (href: string) => {
    setOffen(false);
    setAuswahl(-1);
    feld.current?.blur();
    router.push(href);
  };

  let i = -1;
  return (
    <form
      ref={rahmen}
      className="admin-suche"
      role="search"
      action="/admin/suche"
      onSubmit={(e) => {
        e.preventDefault();
        if (!q) return;
        gehe(auswahl >= 0 && flach[auswahl] ? flach[auswahl].href : alleHref);
      }}
    >
      <input
        ref={feld}
        id="admin-suche-feld"
        className="eingabe admin-suche-feld"
        type="search"
        name="q"
        autoComplete="off"
        value={text}
        placeholder={tx.platzhalter}
        aria-label={tx.label}
        aria-keyshortcuts="/"
        role="combobox"
        aria-expanded={zeigen}
        aria-controls="admin-suche-liste"
        aria-autocomplete="list"
        aria-activedescendant={zeigen && auswahl >= 0 ? `admin-suche-${auswahl}` : undefined}
        onChange={(e) => {
          setText(e.target.value);
          setOffen(true);
        }}
        onFocus={() => setOffen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOffen(true);
            setAuswahl((a) => Math.min(a + 1, flach.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setAuswahl((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") {
            if (offen && q) setOffen(false);
            else feld.current?.blur();
          }
        }}
      />
      <kbd className="admin-suche-taste" aria-hidden>
        /
      </kbd>
      {zeigen && (
        <div className="admin-suche-liste" id="admin-suche-liste" role="listbox" aria-label={tx.trefferLabel}>
          {gruppen === null ? (
            <p className="leise klein admin-suche-leer">{tx.laedt}</p>
          ) : flach.length === 0 ? (
            <p className="leise klein admin-suche-leer">{tx.nichts}</p>
          ) : (
            gruppen.map((g) => (
              <div key={g.id} className="admin-suche-gruppe" data-gruppe={g.id}>
                <p className="admin-suche-titel">{suchGruppe(g, sprache)}</p>
                {g.eintraege.map((t) => {
                  i++;
                  const nr = i;
                  return (
                    <div
                      key={t.href + t.titel}
                      id={`admin-suche-${nr}`}
                      role="option"
                      aria-selected={nr === auswahl}
                      className={`admin-suche-eintrag${nr === auswahl ? " aktiv" : ""}`}
                      onMouseMove={() => nr !== auswahl && setAuswahl(nr)}
                    >
                      <Link href={t.href} className="admin-suche-link" onClick={() => setOffen(false)}>
                        <b>{suchTitel(t.titel, sprache, g.id)}</b>
                        {t.unter && <small>{suchText(t.unter, sprache)}</small>}
                      </Link>
                      {t.aktionen?.map((a) => (
                        <Link key={a.href} href={a.href} className="admin-suche-aktion klein" onClick={() => setOffen(false)} tabIndex={-1}>
                          {suchText(a.text, sprache)}
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))
          )}
          <Link href={alleHref} className="admin-suche-alle klein" onClick={() => setOffen(false)}>
            {tx.alle(q)}
          </Link>
        </div>
      )}
    </form>
  );
}
