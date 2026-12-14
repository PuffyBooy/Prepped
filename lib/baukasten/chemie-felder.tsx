"use client";

/**
 * Baukasten-Felder der Chemie-Bausteine (Schalter molekuel / reaktionsgleichung), eingebunden in
 * lib/baukasten/puck-config.tsx:
 *   - Molekül: Vorlage (füllt beim Wählen Name, Summenformel, Atome und Bindungen – danach frei änderbar), Atome kurz
 *     als Text („C, C, O“, Ladung „N+“, Koordinaten „C 0 0 0“), Bindungen („1-2, 2=3, 3#4“), Prüfung der Summenformel
 *     gegen die Atome, Frage „Finde die …-Gruppe“ nur mit Gruppen, die es im Molekül gibt.
 *   - Reaktionsgleichung: Formeln links/rechts mit Vorschau (Fe₂O₃) und Prüfung: Prepped gleicht selbst aus und sagt,
 *     wenn die Gleichung unlösbar oder mehrdeutig ist.
 */
import { useState, type ReactElement } from "react";
import { createUsePuck, type ComponentConfig, type CustomField, type Field, type Fields } from "@puckeditor/core";
import { formelVorschau, gleichungText, molekuelAusBlock, reaktionErgebnis, type MolekuelBlock } from "@/lib/chemie/bausteine";
import { hillFormel, formelTextUnicode } from "@/lib/chemie/formel";
import { GRUPPEN_DE } from "@/lib/chemie/gruppen-texte";
import { GRUPPEN_ARTEN, MAX_ATOME, MOL_VORLAGEN, molVorlage, type MolAtomEingabe, type MolBindungEingabe } from "@/lib/chemie/molekuel";

type Props = Record<string, unknown>;

const usePuck = createUsePuck();

const text = (label: string): Field => ({ type: "text", label });
const lang = (label: string): Field => ({ type: "textarea", label });
const janein = (label: string): Field => ({
  type: "radio",
  label,
  options: [
    { label: "Ja", value: true },
    { label: "Nein", value: false },
  ],
});

/* ------------------------------ Atome und Bindungen als kurzer Text ------------------------------ */

const zahlText = (x: number) => String(Math.round(x * 1000) / 1000);

export function atomeAlsText(atome: MolAtomEingabe[]): string {
  const mitKoord = atome.some((a) => a.x !== undefined);
  const eins = (a: MolAtomEingabe) => `${a.el}${a.ladung ? (a.ladung > 0 ? "+" : "-") + (Math.abs(a.ladung) > 1 ? Math.abs(a.ladung) : "") : ""}${a.x !== undefined && a.y !== undefined && a.z !== undefined ? ` ${zahlText(a.x)} ${zahlText(a.y)} ${zahlText(a.z)}` : ""}`;
  return atome.map(eins).join(mitKoord ? "\n" : ", ");
}

/** „C, C, O“ / „N+“ / „O-2“ / „C 0 1.2 -0.5“ (je Zeile) → Atome; Fehlertext bei Unsinn */
export function atomeLesen(s: string): { atome: MolAtomEingabe[] } | { fehler: string } {
  const teile = s
    .split(/[\n,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (teile.length > MAX_ATOME) return { fehler: `Höchstens ${MAX_ATOME} Atome.` };
  const atome: MolAtomEingabe[] = [];
  for (const [i, t] of teile.entries()) {
    const m = t.match(/^([A-Za-z]{1,2})\s*(?:\^?([+-])(\d)?|(\d)([+-]))?(?:\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?))?$/);
    if (!m) return { fehler: `Atom ${i + 1} („${t}“): so schreiben: C, N+, O-, oder C 0 0 0 (mit Koordinaten in Å).` };
    const el = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    const zeichen = m[2] ?? m[5];
    const n = Number(m[3] ?? m[4] ?? 1);
    const a: MolAtomEingabe = { el };
    if (zeichen) a.ladung = (zeichen === "+" ? 1 : -1) * n;
    if (m[6] !== undefined) {
      a.x = Number(m[6]);
      a.y = Number(m[7]);
      a.z = Number(m[8]);
    }
    atome.push(a);
  }
  return { atome };
}

const ZEICHEN: Record<number, string> = { 1: "-", 2: "=", 3: "#" };
export function bindungenAlsText(b: MolBindungEingabe[]): string {
  return b.map((x) => `${x.a}${ZEICHEN[x.ordnung] ?? "-"}${x.b}`).join(", ");
}

/** „1-2, 2=3, 3#4“ (auch ≡) → Bindungen */
export function bindungenLesen(s: string): { bindungen: MolBindungEingabe[] } | { fehler: string } {
  const teile = s
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const bindungen: MolBindungEingabe[] = [];
  for (const t of teile) {
    const m = t.match(/^(\d{1,2})([-=#≡])(\d{1,2})$/);
    if (!m) return { fehler: `„${t}“: so schreiben: 1-2 (einfach), 2=3 (doppelt), 3#4 (dreifach).` };
    bindungen.push({ a: Number(m[1]), b: Number(m[3]), ordnung: m[2] === "-" ? 1 : m[2] === "=" ? 2 : 3 });
  }
  return { bindungen };
}

/** Textfeld, das eine Liste als kurzen Text bearbeitet: tippen bleibt stehen, auch wenn es kurz nicht lesbar ist */
function KurzTextFeld<T>({ wert, alsText, lesen, onChange, name, readOnly, titel, hilfe, feld }: { wert: T; alsText: (w: T) => string; lesen: (s: string) => T | string; onChange: (w: T) => void; name: string; readOnly?: boolean; titel: string; hilfe: string; feld: string }) {
  const aussen = alsText(wert);
  const [eingabe, setEingabe] = useState(aussen);
  const [zuletzt, setZuletzt] = useState(aussen);
  const [fehler, setFehler] = useState("");
  // von außen geändert (z. B. Vorlage gewählt): Text neu setzen
  if (aussen !== zuletzt) {
    setZuletzt(aussen);
    const g = lesen(eingabe);
    if (typeof g === "string" || alsText(g) !== aussen) {
      setEingabe(aussen);
      setFehler("");
    }
  }
  return (
    <label className="bk-feld-liste" data-feld={feld}>
      <span className="bk-feld-titel">{titel}</span>
      <textarea
        name={name}
        rows={2}
        readOnly={readOnly}
        value={eingabe}
        aria-invalid={fehler ? true : undefined}
        onChange={(e) => {
          setEingabe(e.target.value);
          const g = lesen(e.target.value);
          if (typeof g === "string") setFehler(g);
          else {
            setFehler("");
            setZuletzt(alsText(g));
            onChange(g);
          }
        }}
      />
      <span className="klein leise">{hilfe}</span>
      {fehler && <span className="meldung fehler klein">{fehler}</span>}
    </label>
  );
}

const atomeFeld: CustomField<MolAtomEingabe[] | undefined> = {
  type: "custom",
  label: "Atome",
  render: ({ value, onChange, readOnly, name }): ReactElement => (
    <KurzTextFeld
      wert={value ?? []}
      alsText={atomeAlsText}
      lesen={(s) => {
        const g = atomeLesen(s);
        return "fehler" in g ? g.fehler : g.atome;
      }}
      onChange={onChange}
      name={name}
      readOnly={readOnly}
      titel="Atome (in dieser Reihenfolge nummeriert: 1, 2, 3 …)"
      hilfe="z. B. „C, C, O“ – Ladung „N+“, „O-“; mit 3D-Koordinaten in Å je Zeile „C 0 0 0“. Wasserstoff ergänzt Prepped (siehe unten)."
      feld="mol-atome"
    />
  ),
};

const bindungenFeld: CustomField<MolBindungEingabe[] | undefined> = {
  type: "custom",
  label: "Bindungen",
  render: ({ value, onChange, readOnly, name }): ReactElement => (
    <KurzTextFeld
      wert={value ?? []}
      alsText={bindungenAlsText}
      lesen={(s) => {
        const g = bindungenLesen(s);
        return "fehler" in g ? g.fehler : g.bindungen;
      }}
      onChange={onChange}
      name={name}
      readOnly={readOnly}
      titel="Bindungen zwischen den Atom-Nummern"
      hilfe="1-2 einfach, 2=3 doppelt, 3#4 dreifach – getrennt mit Beistrich."
      feld="mol-bindungen"
    />
  ),
};

/**
 * Summenformel mit Prüfung gegen die Atome. Den aktuellen Stand (Atome, Bindungen …) liest das Feld direkt aus Puck –
 * resolveFields greift beim bloßen Auswählen nicht zuverlässig (wie bei der Reaktionsgleichung).
 */
function MolFormel({ value, onChange, readOnly, name, stand }: { value: string | undefined; onChange: (v: string) => void; readOnly?: boolean; name: string; stand: Props }): ReactElement {
  const gewaehlt = usePuck((s) => (s.selectedItem?.type === "molekuel" ? (s.selectedItem.props as Props) : null));
  const b = (gewaehlt ?? stand) as unknown as MolekuelBlock;
  const e = molekuelAusBlock({ ...b, formel: value ?? "" }, true);
  let pruefung: ReactElement;
  if (!e.ok) pruefung = <span className="meldung fehler klein">{e.fehler}</span>;
  else {
    const aus = formelTextUnicode(hillFormel(e.molekuel.formel));
    pruefung =
      e.molekuel.formelPasst === true ? (
        <span className="meldung ok klein">✓ passt zu den Atomen ({aus})</span>
      ) : e.molekuel.formelPasst === false ? (
        <span className="meldung fehler klein">Die Atome ergeben {aus} – Summenformel oder Atome prüfen.</span>
      ) : (
        <span className="klein leise">Aus den Atomen: {aus}</span>
      );
  }
  return (
    <div className="bk-feld-liste" data-feld="mol-formel">
      <label className="bk-feld-liste">
        <span className="bk-feld-titel">Summenformel (wird gegen die Atome geprüft)</span>
        <input className="eingabe" name={name} readOnly={readOnly} value={value ?? ""} placeholder="z. B. C2H5OH" onChange={(ev) => onChange(ev.target.value)} />
      </label>
      <span data-feld="mol-pruefung">{pruefung}</span>
      {e.ok &&
        e.warnungen.map((w) => (
          <span key={w} className="meldung fehler klein">
            {w}
          </span>
        ))}
    </div>
  );
}

function formelFeld(props: Props): CustomField<string | undefined> {
  return {
    type: "custom",
    label: "Summenformel",
    render: ({ value, onChange, readOnly, name }): ReactElement => <MolFormel value={value} onChange={onChange} readOnly={readOnly} name={name} stand={props} />,
  };
}

export const MOLEKUEL_FELDER: Fields = {
  vorlage: {
    type: "select",
    label: "Vorlage (füllt Name, Formel, Atome und Bindungen)",
    options: [{ label: "– eigenes Molekül –", value: "" }, ...MOL_VORLAGEN.map((v) => ({ label: `${v.name} (${formelTextUnicode(v.formel)})`, value: v.id }))],
  },
  name: text("Name des Moleküls"),
  formel: formelFeld({}) as Field,
  titel: text("Titel (leer = Name)"),
  text: lang("Arbeitsauftrag (Markdown), z. B. „Dreh das Modell: Warum ist Wasser gewinkelt?“"),
  atome: atomeFeld as Field,
  bindungen: bindungenFeld as Field,
  wasserstoff: janein("Fehlende Wasserstoff-Atome automatisch ergänzen?"),
  ansicht: {
    type: "select",
    label: "Ansicht",
    options: [
      { label: "Strukturformel und 3D-Modell", value: "beide" },
      { label: "Nur Strukturformel", value: "struktur" },
      { label: "Nur 3D-Modell", value: "modell" },
    ],
  },
  strich: {
    type: "radio",
    label: "Strukturformel zuerst als",
    options: [
      { label: "Valenzstrichformel", value: "valenz" },
      { label: "Skelettformel", value: "skelett" },
    ],
  },
  gruppen: janein("Funktionelle Gruppen markieren (antippbar mit Erklärung)?"),
  finde: { type: "select", label: "Frage „Finde die …-Gruppe“", options: [{ label: "– keine Frage –", value: "" }] },
};

/** Felder passend zum Stand: Formel-Prüfung mit den aktuellen Atomen, Frage nur mit Gruppen aus dem Molekül */
export function molekuelFelder(fields: Fields, props: Props): Fields {
  const e = molekuelAusBlock(props as unknown as MolekuelBlock, true);
  const arten = e.ok ? GRUPPEN_ARTEN.filter((a) => e.molekuel.gruppen.some((g) => g.art === a)) : [];
  return {
    ...fields,
    // Puck übernimmt neue Felder nur, wenn sie sich (ohne Funktionen) unterscheiden – darum der Stand als Schlüssel
    formel: { ...formelFeld(props), stand: JSON.stringify([props.vorlage, props.atome, props.bindungen, props.wasserstoff]) } as Field,
    finde: { type: "select", label: "Frage „Finde die …-Gruppe“", options: [{ label: "– keine Frage –", value: "" }, ...arten.map((a) => ({ label: `Finde die ${GRUPPEN_DE[a].name}`, value: a }))] },
  };
}

/** Was eine gewählte Vorlage übernimmt: Name, Summenformel, Atome, Bindungen und Schreibweise */
function mitVorlage(props: Props): Props {
  const v = molVorlage(String(props.vorlage ?? ""));
  return v ? { ...props, name: v.name, formel: v.formel, atome: v.atome, bindungen: v.bindungen, wasserstoff: v.wasserstoff, strich: v.strich, finde: "" } : props;
}

/** Vorlage gewählt → Felder des Bausteins füllen */
export const molekuelDaten: NonNullable<ComponentConfig["resolveData"]> = (data, { changed }) => (changed.vorlage ? { ...data, props: mitVorlage(data.props ?? {}) } : data);

/** resolveFields läuft vor resolveData: bei neuer Vorlage schon mit deren Atomen prüfen */
export const molekuelFelderAufloesen = (fields: Fields) => (data: { props: Props }, { changed }: { changed: Partial<Record<string, boolean>> }) => molekuelFelder(fields, changed.vorlage ? mitVorlage(data.props) : data.props);

/* ------------------------------ Reaktionsgleichung ------------------------------ */

/**
 * Prüfung der Gleichung unter „Produkte“: liest den gewählten Baustein direkt aus Puck (resolveFields greift beim
 * bloßen Auswählen nicht zuverlässig – die Prüfung soll aber sofort dastehen).
 */
function RgPruefung(): ReactElement | null {
  const props = usePuck((s) => (s.selectedItem?.type === "reaktionsgleichung" ? (s.selectedItem.props as Props) : null));
  if (!props) return null;
  const links = ((props.links as string[]) ?? []).map((x) => x.trim()).filter(Boolean);
  const rechts = ((props.rechts as string[]) ?? []).map((x) => x.trim()).filter(Boolean);
  const e = reaktionErgebnis({ links, rechts });
  return (
    <span data-feld="rg-pruefung">
      {e.status === "ok" ? (
        <span className="meldung ok klein">✓ Lösung: {gleichungText(links, rechts, e.koeffizienten, props.zustaende === true)}</span>
      ) : (
        <span className="meldung fehler klein">{e.status === "fehler" ? e.fehler : e.grund}</span>
      )}
    </span>
  );
}

function formelListe(label: string, feld: string, pruefen: boolean): CustomField<string[] | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const werte = value ?? [];
      return (
        <div className="bk-feld-liste" data-feld={feld}>
          <span className="bk-feld-titel">{label}</span>
          {werte.map((w, i) => {
            const v = w.trim() ? formelVorschau(w) : null;
            return (
              <div key={i} className="bk-feld-liste">
                <div className="reihe">
                  <input className="eingabe" name={`${name}.${i}`} value={w} readOnly={readOnly} placeholder="z. B. Fe2O3, Ca(OH)2, SO4^2-, H2O(l)" onChange={(e) => onChange(werte.map((x, j) => (j === i ? e.target.value : x)))} />
                  {!readOnly && (
                    <button type="button" className="knopf geist klein" aria-label="Stoff entfernen" onClick={() => onChange(werte.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  )}
                </div>
                {v && <span className={v.ok ? "klein leise" : "meldung fehler klein"}>{v.ok ? `→ ${v.text}` : v.text}</span>}
              </div>
            );
          })}
          {!readOnly && werte.length < 6 && (
            <button type="button" className="knopf geist klein" onClick={() => onChange([...werte, ""])}>
              + Stoff
            </button>
          )}
          {pruefen && <RgPruefung />}
        </div>
      );
    },
  };
}

export const REAKTION_FELDER: Fields = {
  titel: text("Titel"),
  text: lang("Arbeitsauftrag (Markdown)"),
  links: formelListe("Ausgangsstoffe (links)", "rg-links", false) as Field,
  rechts: formelListe("Produkte (rechts)", "rg-rechts", true) as Field,
  zustaende: janein("Zustände (s), (l), (g), (aq) anzeigen? (an die Formel anhängen, z. B. H2O(l))"),
};
