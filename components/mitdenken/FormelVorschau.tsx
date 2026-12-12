"use client";

import "katex/dist/katex.min.css";
import "./mitdenken.css";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { formelTeile } from "@/lib/formel-vorschau";
import { bewegungAn } from "@/components/wow/bewegung";
import { useMitdenken } from "./an";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Katex = typeof import("katex").default;
let katexLaden: Promise<Katex> | null = null;

/** Text eines nicht gesteuerten Felds (per id) mitlesen – für Formulare, die den Text nicht im State haben */
function useFeldText(id: string | undefined): string {
  const abo = useMemo(
    () => (neu: () => void) => {
      if (!id) return () => {};
      // am Dokument lauschen: das Feld kann später erscheinen oder neu gebaut werden
      const f = (e: Event) => {
        if ((e.target as HTMLElement | null)?.id === id) neu();
      };
      document.addEventListener("input", f);
      return () => document.removeEventListener("input", f);
    },
    [id],
  );
  return useSyncExternalStore(
    abo,
    () => (id ? ((document.getElementById(id) as HTMLTextAreaElement | HTMLInputElement | null)?.value ?? "") : ""),
    () => "",
  );
}

/**
 * Formel-Vorschau beim Tippen (Schalter „mitdenken“): zeigt unter einem Eingabefeld, wie die getippte Mathe aussieht
 * (x^2 → x², sqrt(2) → √2, 1/3 → Bruch, $…$ so wie es dasteht). Nur, wenn der Text wirklich nach Mathe aussieht
 * (lib/formel-vorschau.ts) – bei normalem Text erscheint nichts. KaTeX wird erst bei der ersten Formel geladen;
 * geht das Setzen schief (z. B. halb getipptes LaTeX), bleibt still die letzte gute Vorschau stehen.
 * Für Screenreader nur Zierde (aria-hidden): das Feld selbst enthält ja schon den Text.
 *
 * `text`: Inhalt eines gesteuerten Felds. `fuer`: id eines nicht gesteuerten Felds (liest bei jeder Eingabe mit).
 * Schalter aus: rendert nichts.
 */
export default function FormelVorschau({ text, fuer, className }: { text?: string; fuer?: string; className?: string }) {
  const an = useMitdenken();
  const t = TEXTE[useSprache()];
  const feldText = useFeldText(an ? fuer : undefined);
  const wert = text ?? feldText;
  const teile = useMemo(() => (an ? formelTeile(wert) : []), [an, wert]);
  const schluessel = teile.join("\u0000");
  // bewegt: beim Erscheinen sanft einblenden (nur mit Bewegung, components/wow/bewegung.ts)
  const [html, setHtml] = useState<{ html: string; bewegt: boolean } | null>(null);
  // nichts mehr zu zeigen: alte Vorschau vergessen, damit beim nächsten Mal nicht kurz die alte aufblitzt
  if (!schluessel && html) setHtml(null);

  useEffect(() => {
    if (!schluessel) return;
    let weg = false;
    katexLaden ??= import("katex").then((k) => k.default);
    katexLaden
      .then((katex) => {
        if (weg) return;
        try {
          const aus = schluessel
            .split("\u0000")
            .map((t) => katex.renderToString(t, { throwOnError: true, strict: "ignore", displayMode: false, output: "html" }))
            .join('<span class="fv-trenner" aria-hidden="true"> · </span>');
          setHtml((alt) => ({ html: aus, bewegt: alt ? alt.bewegt : bewegungAn() }));
        } catch {
          /* halb getippt: letzte gute Vorschau bleibt */
        }
      })
      .catch(() => {
        katexLaden = null;
      });
    return () => {
      weg = true;
    };
  }, [schluessel]);

  if (!an || !schluessel || !html) return null;
  return (
    <div className={`formel-vorschau${html.bewegt ? " fv-bewegt" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true" data-formel-vorschau="">
      <span className="fv-titel">{t.vorschau}</span>
      <span className="fv-formel" dangerouslySetInnerHTML={{ __html: html.html }} />
    </div>
  );
}
