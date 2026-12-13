"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SofortAntwort } from "@/lib/sofort-suche";
import "./sofort-suche.css";
import type { Sprache } from "@/lib/sprache";
import { useSprache } from "@/components/SprachKontext";
import { sucheGemeldet } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";

/**
 * Sofort-Suche (Schalter „mitdenken“, Idee 11): Treffer schon beim Tippen.
 *   useSofortSuche – fragt GET /api/sofort-suche ab 2 Zeichen, entprellt (200 ms), bricht ältere Anfragen ab
 *   Markiert       – Titel mit hervorgehobenen Suchwörtern (Groß-/Kleinschreibung und Umlaute egal, wie lib/suche.ts)
 *   SofortSucheFeld – das Suchfeld auf /suche mit Trefferliste darunter (Enter ohne Auswahl sucht wie bisher)
 * Die Schnellsuche (components/nav/Befehle.tsx) nutzt Hook und Markiert.
 */

export type SofortZeile = { titel: string; unter?: string; href: string; symbol?: string; gruppe?: string };

const SYMBOL: Record<string, string> = { themen: "📄", formeln: "📐", uebungen: "🎯", mitschriften: "📤", chats: "💬", pruefungen: "📅" };

/** Zeichen vereinfachen wie lib/suche.ts (klein, ohne Akzente, ß → ss) */
function zeichenNormal(c: string): string {
  return c.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
}

/** Suchwörter wie lib/suche.ts suchbegriffe (ab 2 Zeichen, höchstens 6) */
export function begriffeAus(q: string): string[] {
  return [...new Set([...q].map(zeichenNormal).join("").split(/[\s,;]+/).filter((w) => w.length >= 2))].slice(0, 6);
}

export function Markiert({ text, begriffe }: { text: string; begriffe: string[] }) {
  if (!begriffe.length) return <>{text}</>;
  let n = "";
  const ursprung: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const z = zeichenNormal(text[i]);
    for (let k = 0; k < z.length; k++) ursprung.push(i);
    n += z;
  }
  const an = new Array<boolean>(text.length).fill(false);
  for (const b of begriffe) {
    for (let i = n.indexOf(b); i >= 0; i = n.indexOf(b, i + b.length)) for (let k = i; k < i + b.length; k++) an[ursprung[k]] = true;
  }
  const teile: { t: string; m: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const l = teile[teile.length - 1];
    if (l && l.m === an[i]) l.t += text[i];
    else teile.push({ t: text[i], m: an[i] });
  }
  return <>{teile.map((s, i) => (s.m ? <mark key={i}>{s.t}</mark> : <span key={i}>{s.t}</span>))}</>;
}

/** Antwort für genau diesen Text (sonst null: zu kurz, aus, oder die Antwort ist noch unterwegs) */
export function useSofortSuche(text: string, an: boolean): SofortAntwort | null {
  const q = text.trim().slice(0, 100);
  const [stand, setStand] = useState<SofortAntwort | null>(null);
  useEffect(() => {
    if (!an || q.length < 2) return;
    const abbruch = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/sofort-suche?q=${encodeURIComponent(q)}`, { signal: abbruch.signal });
        if (r.ok) setStand((await r.json()) as SofortAntwort);
      } catch {
        // abgebrochen oder offline – dann eben ohne Sofort-Treffer
      }
    }, 200);
    return () => {
      clearTimeout(t);
      abbruch.abort();
    };
  }, [q, an]);
  return an && q.length >= 2 && stand?.q === q ? stand : null;
}

/** Treffer als Zeilen (mit Gruppenname); ohne `ohne` schon gezeigte Adressen */
export function sofortZeilen(a: SofortAntwort | null, ohne: Set<string> = new Set()): SofortZeile[] {
  if (!a) return [];
  return a.gruppen.flatMap((g) => g.eintraege.filter((e) => !ohne.has(e.href)).map((e) => ({ ...e, symbol: SYMBOL[g.id] ?? "→", gruppe: g.name })));
}

/** Zeile „Frag den Tutor: „…““ – öffnet den Tutor mit der Frage im Feld (nicht abgeschickt, components/mitdenken/FrageEinsetzen.tsx) */
export function tutorZeile(q: string, sprache: Sprache = "de"): SofortZeile {
  const t = TEXTE[sprache].suche;
  return { titel: t.tutorTitel(q), unter: t.tutorUnter, href: `/tutor?neu=1&frage=${encodeURIComponent(q)}`, symbol: "💬", gruppe: t.nichtsGefunden };
}

/** Öffnen: Seiten über den Router, Dateien (Formelsammlung-PDF unter /api/) als ganz normale Adresse */
export function zeileOeffnen(router: ReturnType<typeof useRouter>, href: string) {
  if (href.startsWith("/api/")) window.location.assign(href);
  else router.push(href);
}

/** Suchfeld auf /suche: Treffer beim Tippen darunter. ↑/↓ wählen, Enter öffnet die Auswahl (ohne Auswahl: suchen wie bisher), Esc schließt. */
export default function SofortSucheFeld({ q: start }: { q: string }) {
  const router = useRouter();
  const sprache = useSprache();
  const t = TEXTE[sprache].suche;
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState(start);
  const [offen, setOffen] = useState(false);
  const [auswahl, setAuswahl] = useState(-1);
  const antwort = useSofortSuche(text, offen);
  const q = text.trim();
  const zeilen = sofortZeilen(antwort);
  const liste = antwort && zeilen.length === 0 && antwort.tutor ? [tutorZeile(q, sprache)] : zeilen;
  const zeigen = offen && antwort !== null && (liste.length > 0 || q.length >= 2);
  const begriffe = antwort?.begriffe ?? [];
  const anzahl = zeilen.length;

  // Nutzungsmessung: nur die letzte Suche nach einer Pause zählt (ohne Suchtext); null = noch keine Antwort
  useEffect(() => {
    if (!offen || text === start) return;
    sucheGemeldet("sofort", antwort?.begriffe.length ?? 0, antwort ? anzahl : null);
  }, [offen, antwort, anzahl, text, start]);

  const oeffnen = (z: SofortZeile | undefined) => {
    if (!z) return;
    setOffen(false);
    zeileOeffnen(router, z.href);
  };

  return (
    <form
      ref={formRef}
      action="/suche"
      className="suchform sofort-feld"
      role="search"
      // abgeschickt: zählt als Suche auf /suche, nicht doppelt als Sofort-Suche
      onSubmit={() => sucheGemeldet("sofort", 0, null)}
      onBlur={() =>
        setTimeout(() => {
          if (!formRef.current?.contains(document.activeElement)) setOffen(false);
        }, 120)
      }
    >
      <input
        className="eingabe"
        type="search"
        name="q"
        value={text}
        placeholder={t.platzhalter}
        autoFocus
        aria-label={t.label}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={zeigen}
        aria-controls={`${id}-liste`}
        aria-activedescendant={zeigen && auswahl >= 0 ? `${id}-${auswahl}` : undefined}
        onChange={(e) => {
          setText(e.target.value);
          setOffen(true);
          setAuswahl(-1);
        }}
        onFocus={() => {
          if (q.length >= 2 && text !== start) setOffen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && liste.length) {
            e.preventDefault();
            setOffen(true);
            setAuswahl((a) => Math.min(a + 1, liste.length - 1));
          } else if (e.key === "ArrowUp" && liste.length) {
            e.preventDefault();
            setAuswahl((a) => Math.max(a - 1, -1));
          } else if (e.key === "Enter" && zeigen && auswahl >= 0) {
            e.preventDefault();
            oeffnen(liste[auswahl]);
          } else if (e.key === "Escape" && zeigen) {
            e.preventDefault();
            setOffen(false);
            setAuswahl(-1);
          }
        }}
      />
      <button className="knopf" type="submit">
        {t.suchen}
      </button>
      {zeigen && (
        <ul id={`${id}-liste`} className="sofort-liste" role="listbox" aria-label={t.treffer} data-test="sofort-liste">
          {liste.length === 0 && <li className="sofort-leer leise klein">{t.leer}</li>}
          {liste.map((z, i) => (
            <SofortEintrag key={z.href + z.titel} z={z} i={i} id={id} vorher={liste[i - 1]?.gruppe} aktiv={i === auswahl} begriffe={begriffe} onWahl={() => oeffnen(z)} onZeigen={() => setAuswahl(i)} />
          ))}
        </ul>
      )}
    </form>
  );
}

function SofortEintrag({ z, i, id, vorher, aktiv, begriffe, onWahl, onZeigen }: { z: SofortZeile; i: number; id: string; vorher?: string; aktiv: boolean; begriffe: string[]; onWahl: () => void; onZeigen: () => void }) {
  return (
    <>
      {z.gruppe && z.gruppe !== vorher && (
        <li className="sofort-gruppe" role="presentation">
          {z.gruppe}
        </li>
      )}
      <li id={`${id}-${i}`} role="option" aria-selected={aktiv} className={aktiv ? "aktiv" : undefined} onMouseEnter={onZeigen}>
        <a
          href={z.href}
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            onWahl();
          }}
        >
          <span aria-hidden>{z.symbol ?? "→"}</span>
          <span>
            <Markiert text={z.titel} begriffe={begriffe} />
            {z.unter && <small>{z.unter}</small>}
          </span>
        </a>
      </li>
    </>
  );
}
