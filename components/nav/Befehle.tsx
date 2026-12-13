"use client";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useMitdenken } from "@/components/mitdenken/an";
import { useSprache } from "@/components/SprachKontext";
import { NAV_TEXTE } from "./texte";
import { sucheGemeldet } from "@/lib/browser/nutzung";
import { begriffeAus, Markiert, sofortZeilen, tutorZeile, useSofortSuche, zeileOeffnen } from "@/components/mitdenken/SofortSuche";

export type Befehl = { titel: string; unter?: string; href: string; symbol?: string };

const normal = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");

/** Öffnet die Schnellsuche (z. B. vom Such-Knopf in der Leiste) */
export function befehleOeffnen() {
  window.dispatchEvent(new Event("befehle-oeffnen"));
}

type LiveGruppe = { id: string; name: string; eintraege: { titel: string; unter: string; href: string }[] };
const LIVE_SYMBOL: Record<string, string> = { personen: "👤", schulen: "🏫", klassen: "👥", kurse: "🎓" };

/**
 * Schnellsuche mit Strg+K (Mac: ⌘K) oder „/“: Seiten, Fächer, Themen, Prüfungen und Kurse finden und mit Enter öffnen.
 * Unten immer „Im ganzen Stoff suchen“ (Volltextsuche).
 * Admin (adminSuche): zusätzlich Personen, Schulen, Klassen und Kurse live über /api/admin/suche (Etappe 3c) und
 * „In allem suchen (Admin)“ → /admin/suche?q=….
 * stoffSuche=false (Feature-Schalter „Suche im Stoff“ aus): ohne „Im ganzen Stoff suchen“.
 * Schalter „mitdenken“ (Sofort-Suche, components/mitdenken/SofortSuche.tsx): beim Tippen dazu gruppierte Treffer aus
 * /api/sofort-suche (Lernseiten, Formeln, Übungssets, Mitschriften, Tutor-Chats, Prüfungen), Suchwörter markiert; ohne
 * Treffer „Frag den Tutor: „…““. Die erste Zeile (Enter) bleibt wie bisher.
 */
export default function Befehle({ eintraege, adminSuche = false, stoffSuche = true }: { eintraege: Befehl[]; adminSuche?: boolean; stoffSuche?: boolean }) {
  const router = useRouter();
  const t = NAV_TEXTE[useSprache()].befehle;
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const [auswahl, setAuswahl] = useState(0);
  const eingabe = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState<{ q: string; liste: Befehl[] }>({ q: "", liste: [] });
  const mitdenken = useMitdenken();
  const sofort = useSofortSuche(text, mitdenken && offen);

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const ziel = e.target as HTMLElement | null;
      const imFeld = ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" || ziel.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOffen((o) => !o);
      } else if (e.key === "/" && !imFeld && !document.getElementById("admin-suche-feld")) {
        // im Admin-Bereich gehört „/“ dem Suchfeld oben (app/admin/AdminSuche.tsx)
        e.preventDefault();
        setOffen(true);
      }
    };
    const oeffnen = () => setOffen(true);
    window.addEventListener("keydown", taste);
    window.addEventListener("befehle-oeffnen", oeffnen);
    return () => {
      window.removeEventListener("keydown", taste);
      window.removeEventListener("befehle-oeffnen", oeffnen);
    };
  }, []);

  useEffect(() => {
    if (offen) setTimeout(() => eingabe.current?.focus(), 10);
  }, [offen]);

  const treffer = useMemo(() => {
    const t = normal(text.trim());
    const liste = t ? eintraege.filter((e) => normal(`${e.titel} ${e.unter ?? ""}`).includes(t)) : eintraege.slice(0, 8);
    // Treffer am Wortanfang zuerst
    return t ? liste.sort((a, b) => Number(!normal(a.titel).startsWith(t)) - Number(!normal(b.titel).startsWith(t))).slice(0, 12) : liste;
  }, [text, eintraege]);

  // Admin: Personen/Schulen/Klassen/Kurse live dazu (entprellt, je Gruppe höchstens 3)
  useEffect(() => {
    const q = text.trim();
    if (!adminSuche || !offen || q.length < 2) return;
    const abbruch = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin/suche?q=${encodeURIComponent(q)}`, { signal: abbruch.signal });
        if (!r.ok) return;
        const j = (await r.json()) as { gruppen?: LiveGruppe[] };
        const liste = (j.gruppen ?? [])
          .filter((g) => LIVE_SYMBOL[g.id])
          .flatMap((g) => g.eintraege.slice(0, 3).map((e) => ({ titel: e.titel, unter: `${g.name} · ${e.unter}`, href: e.href, symbol: LIVE_SYMBOL[g.id] })));
        setLive({ q, liste });
      } catch {
        // abgebrochen – nichts tun
      }
    }, 250);
    return () => {
      clearTimeout(t);
      abbruch.abort();
    };
  }, [text, offen, adminSuche]);

  const q = text.trim();
  const liveTreffer = adminSuche && live.q === q ? live.liste.filter((l) => !treffer.some((t) => t.href === l.href)) : [];
  // Sofort-Suche: Treffer, die oben noch nicht stehen; „Frag den Tutor“ nur, wenn gar nichts passt
  const sofortTreffer = sofortZeilen(sofort, new Set([...treffer, ...liveTreffer].map((t) => t.href)));
  const keinTreffer = sofort !== null && treffer.length + liveTreffer.length + sofortTreffer.length === 0;
  const alle: (Befehl & { gruppe?: string })[] = q
    ? [
        ...treffer,
        ...liveTreffer,
        ...sofortTreffer,
        ...(stoffSuche ? [{ titel: t.imStoff(q), href: `/suche?q=${encodeURIComponent(q)}`, symbol: "🔎", gruppe: sofortTreffer.length ? t.mehr : undefined }] : []),
        ...(keinTreffer && sofort?.tutor ? [tutorZeile(q)] : []),
        ...(adminSuche ? [{ titel: t.adminSuche(q), unter: t.adminSucheUnter, href: `/admin/suche?q=${encodeURIComponent(q)}`, symbol: "🗂️" }] : []),
      ]
    : treffer;

  const begriffe = mitdenken ? (sofort?.begriffe ?? begriffeAus(q)) : [];
  const sofortAnzahl = treffer.length + liveTreffer.length + sofortTreffer.length;

  // Nutzungsmessung (nur mit Sofort-Suche): letzte Suche nach einer Pause, ohne Suchtext. Zumachen bricht sie nicht
  // ab (aufgeben ohne Treffer soll zählen), nur eine geänderte Suche.
  useEffect(() => {
    if (!offen) return;
    sucheGemeldet("schnellsuche", sofort?.begriffe.length ?? 0, sofort ? sofortAnzahl : null);
  }, [offen, sofort, sofortAnzahl]);

  if (!offen) return null;
  const schliessen = () => {
    setOffen(false);
    setText("");
    setAuswahl(0);
  };
  const gehe = (b: Befehl | undefined) => {
    if (!b) return;
    schliessen();
    if (mitdenken) zeileOeffnen(router, b.href);
    else router.push(b.href);
  };

  return (
    <div className="befehle-hintergrund" onClick={schliessen}>
      <div className="befehle" role="dialog" aria-label={t.dialog} onClick={(e) => e.stopPropagation()}>
        <input
          ref={eingabe}
          className="befehle-eingabe"
          value={text}
          placeholder={t.platzhalter}
          aria-label={t.suchen}
          aria-controls="befehle-liste"
          aria-activedescendant={alle[auswahl] ? `befehl-${auswahl}` : undefined}
          onChange={(e) => {
            setText(e.target.value);
            setAuswahl(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAuswahl((a) => Math.min(a + 1, alle.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAuswahl((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              gehe(alle[auswahl]);
            } else if (e.key === "Escape") schliessen();
          }}
        />
        <ul id="befehle-liste" className="befehle-liste" role="listbox">
          {alle.length === 0 && <li className="leise klein befehle-leer">{t.nichts}</li>}
          {alle.map((b, i) => (
            <Fragment key={b.href + b.titel}>
              {mitdenken && b.gruppe && b.gruppe !== alle[i - 1]?.gruppe && (
                <li className="befehle-gruppe" role="presentation">
                  {b.gruppe}
                </li>
              )}
              <li id={`befehl-${i}`} role="option" aria-selected={i === auswahl} className={i === auswahl ? "aktiv" : undefined} onMouseEnter={() => setAuswahl(i)} onClick={() => gehe(b)}>
                <span aria-hidden>{b.symbol ?? "→"}</span>
                <span>
                  {mitdenken && q ? <Markiert text={b.titel} begriffe={begriffe} /> : b.titel}
                  {b.unter && <small>{b.unter}</small>}
                </span>
              </li>
            </Fragment>
          ))}
        </ul>
        <p className="befehle-fuss">
          <kbd>↑</kbd> <kbd>↓</kbd> {t.auswaehlen} · <kbd>Enter</kbd> {t.oeffnen} · <kbd>Esc</kbd> {t.schliessen}
        </p>
      </div>
    </div>
  );
}
