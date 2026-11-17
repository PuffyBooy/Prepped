"use client";
import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type SelectHTMLAttributes } from "react";

/**
 * Auswahlliste im Prepped-Design statt der Liste des Betriebssystems.
 * Wird genau wie <select> verwendet (mit <option> und <optgroup> als Kinder, value/defaultValue/onChange/name/id).
 * Dahinter liegt ein echtes, unsichtbares <select>: Formulare, „sofort speichern“ und Tests funktionieren wie gewohnt.
 * Bedienbar mit Maus, Touch und Tastatur (Pfeile, Enter, Esc, Anfangsbuchstabe).
 */

type Eintrag = { art: "option"; wert: string; text: string; aus: boolean } | { art: "gruppe"; text: string };

function textVon(k: ReactNode): string {
  if (k === null || k === undefined || typeof k === "boolean") return "";
  if (typeof k === "string" || typeof k === "number") return String(k);
  if (Array.isArray(k)) return k.map(textVon).join("");
  if (isValidElement<{ children?: ReactNode }>(k)) return textVon(k.props.children);
  return "";
}

function eintraegeAus(kinder: ReactNode, aus: Eintrag[] = []): Eintrag[] {
  Children.forEach(kinder, (k) => {
    if (!isValidElement<{ value?: string | number; children?: ReactNode; disabled?: boolean; label?: string }>(k)) return;
    if (k.type === "option") {
      const text = textVon(k.props.children);
      aus.push({ art: "option", wert: k.props.value === undefined ? text : String(k.props.value), text, aus: Boolean(k.props.disabled) });
    } else if (k.type === "optgroup") {
      aus.push({ art: "gruppe", text: k.props.label ?? "" });
      eintraegeAus(k.props.children, aus);
    } else if (k.props.children) {
      eintraegeAus(k.props.children, aus); // Fragmente
    }
  });
  return aus;
}

export default function Auswahl({ children, className, style, disabled, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  const nativ = useRef<HTMLSelectElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const listenId = useId();
  const eintraege = eintraegeAus(children);
  const optionen = eintraege.filter((e): e is Extract<Eintrag, { art: "option" }> => e.art === "option");
  const [wert, setWert] = useState(() => String(rest.value ?? rest.defaultValue ?? optionen[0]?.wert ?? ""));
  const [offen, setOffen] = useState(false);
  const [markiert, setMarkiert] = useState(0);
  const [nachOben, setNachOben] = useState(false);
  const [platz, setPlatz] = useState<number | null>(null);
  const label = rest["aria-label"] ?? "";

  // kontrolliert: von außen gesetzter Wert; sonst den Wert des echten <select> übernehmen (z. B. nach Formular-Reset)
  const aktuell = rest.value !== undefined ? String(rest.value) : wert;
  const gewaehlt = optionen.find((o) => o.wert === aktuell) ?? optionen[0];

  useEffect(() => {
    // ohne aria-label: das <label for=…> des Feldes benennt auch den Knopf
    if (!label && rest.id && knopf.current) {
      const l = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(rest.id)}"]`);
      if (l) {
        if (!l.id) l.id = `${rest.id}-label`;
        knopf.current.setAttribute("aria-labelledby", `${l.id} ${knopf.current.id}`);
      }
    }
    // Formular-Reset oder Werte, die Tests direkt setzen: sichtbaren Wert nachziehen
    const s = nativ.current;
    if (!s) return;
    const nachziehen = () => setWert(s.value);
    const nachReset = () => setTimeout(nachziehen);
    const form = s.form;
    form?.addEventListener("reset", nachReset);
    s.addEventListener("change", nachziehen);
    return () => {
      form?.removeEventListener("reset", nachReset);
      s.removeEventListener("change", nachziehen);
    };
  }, [label, rest.id]);

  const waehlen = useCallback((w: string) => {
    const s = nativ.current;
    setOffen(false);
    knopf.current?.focus();
    if (!s || s.value === w) return;
    // wie eine echte Auswahl: Wert setzen und „change“ auslösen (React-onChange, „sofort speichern“, Formulare)
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
    setter?.call(s, w);
    s.dispatchEvent(new Event("input", { bubbles: true }));
    s.dispatchEvent(new Event("change", { bubbles: true }));
    setWert(w);
  }, []);

  const oeffnen = () => {
    if (disabled) return;
    const r = knopf.current?.getBoundingClientRect();
    setNachOben(Boolean(r && window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom));
    // nie über den rechten Bildschirmrand hinaus
    setPlatz(r ? Math.max(200, window.innerWidth - r.left - 12) : null);
    setMarkiert(Math.max(0, optionen.findIndex((o) => o.wert === aktuell)));
    setOffen(true);
  };

  // Klick daneben schließt
  useEffect(() => {
    if (!offen) return;
    const weg = (e: PointerEvent) => {
      if (!knopf.current?.parentElement?.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("pointerdown", weg);
    return () => document.removeEventListener("pointerdown", weg);
  }, [offen]);

  // markierten Eintrag sichtbar halten
  useLayoutEffect(() => {
    const l = liste.current;
    const el = l?.querySelector<HTMLElement>(`[data-i="${markiert}"]`);
    if (!offen || !l || !el) return;
    // nur in der Liste scrollen, nie die ganze Seite
    if (el.offsetTop < l.scrollTop) l.scrollTop = el.offsetTop - 6;
    else if (el.offsetTop + el.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = el.offsetTop + el.offsetHeight - l.clientHeight + 6;
  }, [offen, markiert]);

  const taste = (e: React.KeyboardEvent) => {
    if (disabled) return;
    const weiter = (r: number) => {
      let i = markiert;
      for (let n = 0; n < optionen.length; n++) {
        i = (i + r + optionen.length) % optionen.length;
        if (!optionen[i].aus) break;
      }
      setMarkiert(i);
    };
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!offen) oeffnen();
      else weiter(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (offen && optionen[markiert] && !optionen[markiert].aus) waehlen(optionen[markiert].wert);
      else oeffnen();
    } else if (e.key === "Escape" && offen) {
      e.preventDefault();
      setOffen(false);
    } else if (e.key === "Tab") {
      setOffen(false);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const i = optionen.findIndex((o, j) => j > (offen ? markiert : -1) && o.text.toLowerCase().startsWith(e.key.toLowerCase()));
      const j = i >= 0 ? i : optionen.findIndex((o) => o.text.toLowerCase().startsWith(e.key.toLowerCase()));
      if (j >= 0) {
        if (offen) setMarkiert(j);
        else waehlen(optionen[j].wert);
      }
    }
  };

  // Größe und Platz gelten für den Rahmen, Innenabstand und Schrift für den Knopf
  const aussen: React.CSSProperties = {};
  const innen: React.CSSProperties = {};
  for (const [k, v] of Object.entries(style ?? {})) {
    if (/^(width|minWidth|maxWidth|flex|flexGrow|flexShrink|flexBasis|margin|marginTop|marginLeft|marginRight|marginBottom|justifySelf|alignSelf|gridColumn)$/.test(k)) (aussen as Record<string, unknown>)[k] = v;
    else (innen as Record<string, unknown>)[k] = v;
  }

  let index = -1;
  return (
    <span className={`auswahl${offen ? " offen" : ""}${aussen.width === "auto" ? " schmal" : ""}`} style={aussen}>
      <select
        {...rest}
        ref={nativ}
        disabled={disabled}
        className="auswahl-nativ"
        tabIndex={-1}
        aria-hidden
        onFocus={() => knopf.current?.focus()}
        onChange={(e) => {
          setWert(e.target.value);
          rest.onChange?.(e);
        }}
      >
        {children}
      </select>
      <button
        ref={knopf}
        type="button"
        className={`${className ?? "eingabe"} auswahl-knopf`}
        style={innen}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={offen}
        aria-controls={offen ? listenId : undefined}
        id={`${listenId}-knopf`}
        aria-label={label ? `${label}: ${gewaehlt?.text ?? ""}` : undefined}
        onClick={() => (offen ? setOffen(false) : oeffnen())}
        onKeyDown={taste}
      >
        <span className="auswahl-text">{gewaehlt?.text ?? ""}</span>
        <svg className="auswahl-pfeil" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {offen && (
        <ul
          ref={liste}
          id={listenId}
          role="listbox"
          className={`auswahl-liste${nachOben ? " oben" : ""}`}
          style={platz ? { maxWidth: Math.min(420, platz) } : undefined}
          aria-label={label || undefined}
        >
          {eintraege.map((e, n) => {
            if (e.art === "gruppe")
              return (
                <li key={`g${n}`} role="presentation" className="auswahl-gruppe">
                  {e.text}
                </li>
              );
            index++;
            const i = index;
            const ist = e.wert === aktuell;
            return (
              <li
                key={`o${n}`}
                role="option"
                data-i={i}
                aria-selected={ist}
                aria-disabled={e.aus || undefined}
                className={`${i === markiert ? "markiert" : ""}${ist ? " gewaehlt" : ""}${e.aus ? " aus" : ""}`}
                onPointerEnter={() => setMarkiert(i)}
                onClick={() => !e.aus && waehlen(e.wert)}
              >
                <span>{e.text}</span>
                {ist && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </span>
  );
}
