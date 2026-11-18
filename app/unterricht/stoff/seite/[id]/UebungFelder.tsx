"use client";
/**
 * Editor-Felder der Übungen (Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen, Fehler finden,
 * In eigenen Worten, Vokabeln). Die übrigen Bausteine stehen in Editor.tsx.
 */
import { lueckenTeilen, type Block } from "@/lib/bloecke";
import { rechenaufgabePruefen } from "@/lib/rechnen";
import { listeAendern, ListenKnoepfe, Textfeld, Zeile } from "./EditorTeile";

type Props = { b: Block; setze: (b: Block) => void };

function Plus({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={onClick}>
      + {text}
    </button>
  );
}

function Zahl({ label, wert, setze, schritt }: { label: string; wert: number; setze: (n: number) => void; schritt?: number }) {
  return (
    <label className="feld schmal-feld">
      <span className="hilfe">{label}</span>
      <input className="eingabe" type="number" step={schritt ?? "any"} value={Number.isFinite(wert) ? wert : ""} onChange={(e) => setze(Number(e.target.value))} />
    </label>
  );
}

export default function UebungFelder({ b, setze }: Props) {
  const titel = <Zeile label="Titel (optional)" wert={"titel" in b ? b.titel : ""} setze={(t) => setze({ ...b, titel: t } as Block)} />;
  switch (b.typ) {
    case "lueckentext": {
      const anzahl = lueckenTeilen(b.text).filter((t) => t.art === "luecke").length;
      return (
        <>
          {titel}
          <Textfeld
            label="Text – Lücken in doppelte eckige Klammern: [[Antwort]], mehrere richtige mit |: [[Zellteilung|Mitose]]"
            wert={b.text}
            setze={(text) => setze({ ...b, text })}
            platzhalter="Bei der [[Photosynthese]] entsteht aus Wasser und [[Kohlendioxid|CO2]] Traubenzucker."
          />
          <span className={`klein ${anzahl ? "leise" : "meldung fehler"}`}>{anzahl ? `${anzahl} Lücke${anzahl === 1 ? "" : "n"}` : "Noch keine Lücke – setze eine Antwort in [[…]]."}</span>
        </>
      );
    }
    case "zuordnen":
      return (
        <>
          {titel}
          <span className="hilfe">Paare: links bleibt stehen, rechts wird gemischt zur Auswahl angeboten.</span>
          {b.paare.map((p, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.paare.length} setze={(a) => setze({ ...b, paare: listeAendern(b.paare, i, a) })} />
              <div className="formular-raster">
                <Zeile label={`Paar ${i + 1} – links`} wert={p.links} setze={(links) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, links } : x)) })} />
                <Zeile label="rechts (passt dazu)" wert={p.rechts} setze={(rechts) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, rechts } : x)) })} />
              </div>
            </div>
          ))}
          <Plus text="Paar" onClick={() => setze({ ...b, paare: [...b.paare, { links: "", rechts: "" }] })} />
        </>
      );
    case "reihenfolge":
      return (
        <>
          {titel}
          <span className="hilfe">Schritte in der RICHTIGEN Reihenfolge eingeben – angezeigt werden sie gemischt.</span>
          {b.schritte.map((x, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.schritte.length} setze={(a) => setze({ ...b, schritte: listeAendern(b.schritte, i, a) })} />
              <Zeile label={`${i + 1}.`} wert={x} setze={(t) => setze({ ...b, schritte: b.schritte.map((y, j) => (j === i ? t : y)) })} />
            </div>
          ))}
          <Plus text="Schritt" onClick={() => setze({ ...b, schritte: [...b.schritte, ""] })} />
        </>
      );
    case "richtigfalsch":
      return (
        <>
          {titel}
          {b.aussagen.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aussagen: b.aussagen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aussagen.length} setze={(x) => setze({ ...b, aussagen: listeAendern(b.aussagen, i, x) })} />
                <Textfeld kurz label={`Aussage ${i + 1}`} wert={a.aussage} setze={(aussage) => aendern({ aussage })} />
                <div className="reihe" style={{ gap: 12 }}>
                  <label className="haken">
                    <input type="radio" name={`rf-${b.id}-${i}`} checked={a.richtig} onChange={() => aendern({ richtig: true })} /> stimmt
                  </label>
                  <label className="haken">
                    <input type="radio" name={`rf-${b.id}-${i}`} checked={!a.richtig} onChange={() => aendern({ richtig: false })} /> stimmt nicht
                  </label>
                </div>
                <Textfeld kurz label="Erklärung (nach dem Prüfen)" wert={a.erklaerung} setze={(erklaerung) => aendern({ erklaerung })} />
              </div>
            );
          })}
          <Plus text="Aussage" onClick={() => setze({ ...b, aussagen: [...b.aussagen, { aussage: "", richtig: true, erklaerung: "" }] })} />
        </>
      );
    case "rechnen":
      return (
        <>
          {titel}
          <span className="hilfe">
            In Angabe und Lösung: <code>{"{a}"}</code> setzt die Zufallszahl ein, <code>{"{=a*b}"}</code> rechnet. Ergebnis als Formel, z. B. <code>a*b</code>,{" "}
            <code>sqrt(a^2+b^2)</code>, <code>(a+b)/2</code>.
          </span>
          {b.aufgaben.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            const fehler = a.ergebnis.trim() ? rechenaufgabePruefen(a) : null;
            const freie = "abcdefghijklmnopqrstuvwxyz".split("").find((c) => !a.variablen.some((v) => v.name === c)) ?? "z";
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aufgaben.length} setze={(x) => setze({ ...b, aufgaben: listeAendern(b.aufgaben, i, x) })} />
                <Textfeld kurz label={`Aufgabe ${i + 1} – Angabe`} wert={a.frage} setze={(frage) => aendern({ frage })} platzhalter="Ein Rechteck ist {a} cm lang und {b} cm breit. Berechne die Fläche." />
                {a.variablen.map((v, k) => (
                  <div key={k} className="reihe" style={{ gap: 6, alignItems: "flex-end", flexWrap: "wrap" }}>
                    <label className="feld schmal-feld">
                      <span className="hilfe">Variable</span>
                      <input
                        className="eingabe mono"
                        value={v.name}
                        maxLength={1}
                        onChange={(e) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, name: e.target.value.toLowerCase() } : x)) })}
                      />
                    </label>
                    <Zahl label="von" wert={v.min} setze={(min) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, min } : x)) })} />
                    <Zahl label="bis" wert={v.max} setze={(max) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, max } : x)) })} />
                    <Zahl label="Schritt" wert={v.schritt} setze={(schritt) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, schritt } : x)) })} />
                    <button type="button" className="symbol-knopf" onClick={() => aendern({ variablen: a.variablen.filter((_, m) => m !== k) })} title="Variable entfernen">
                      ✕
                    </button>
                  </div>
                ))}
                {a.variablen.length < 6 && <Plus text="Variable" onClick={() => aendern({ variablen: [...a.variablen, { name: freie, min: 1, max: 10, schritt: 1 }] })} />}
                <div className="formular-raster">
                  <Zeile label="Ergebnis (Formel)" wert={a.ergebnis} setze={(ergebnis) => aendern({ ergebnis })} platzhalter="a*b" />
                  <Zeile label="Einheit (optional)" wert={a.einheit} setze={(einheit) => aendern({ einheit })} platzhalter="cm²" />
                  <Zahl label="Nachkommastellen" wert={a.stellen} schritt={1} setze={(stellen) => aendern({ stellen: Math.max(0, Math.min(6, Math.round(stellen) || 0)) })} />
                </div>
                {fehler && <span className="meldung fehler klein">{fehler}</span>}
                <Textfeld kurz label="Lösungsweg (optional)" wert={a.loesung} setze={(loesung) => aendern({ loesung })} platzhalter="A = {a} · {b} = {=a*b} cm²" />
              </div>
            );
          })}
          <Plus text="Rechenaufgabe" onClick={() => setze({ ...b, aufgaben: [...b.aufgaben, { frage: "", variablen: [{ name: "a", min: 1, max: 10, schritt: 1 }], ergebnis: "", einheit: "", stellen: 2, loesung: "" }] })} />
        </>
      );
    case "fehlersuche":
      return (
        <>
          {titel}
          {b.aufgaben.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aufgaben.length} setze={(x) => setze({ ...b, aufgaben: listeAendern(b.aufgaben, i, x) })} />
                <Textfeld kurz label={`Aufgabe ${i + 1} – Angabe`} wert={a.angabe} setze={(angabe) => aendern({ angabe })} />
                <span className="hilfe">Lösungsweg in Schritten – den falschen Schritt markieren:</span>
                {a.schritte.map((s, k) => (
                  <div key={k} className="reihe" style={{ gap: 6 }}>
                    <input type="radio" name={`fs-${b.id}-${i}`} checked={a.fehler === k} onChange={() => aendern({ fehler: k })} aria-label="dieser Schritt ist falsch" title="dieser Schritt ist falsch" />
                    <input className="eingabe klein-eingabe" value={s} placeholder={`Schritt ${k + 1}`} onChange={(e) => aendern({ schritte: a.schritte.map((x, m) => (m === k ? e.target.value : x)) })} />
                    <button
                      type="button"
                      className="symbol-knopf"
                      disabled={a.schritte.length <= 2}
                      onClick={() => aendern({ schritte: a.schritte.filter((_, m) => m !== k), fehler: a.fehler > k ? a.fehler - 1 : a.fehler === k ? 0 : a.fehler })}
                      title="Schritt entfernen"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {a.schritte.length < 20 && <Plus text="Schritt" onClick={() => aendern({ schritte: [...a.schritte, ""] })} />}
                <Textfeld kurz label="Erklärung: was ist falsch, wie wäre es richtig?" wert={a.erklaerung} setze={(erklaerung) => aendern({ erklaerung })} />
              </div>
            );
          })}
          <Plus text="Aufgabe" onClick={() => setze({ ...b, aufgaben: [...b.aufgaben, { angabe: "", schritte: ["", ""], fehler: 0, erklaerung: "" }] })} />
        </>
      );
    case "erklaeren":
      return (
        <>
          {titel}
          <span className="hilfe">Schüler schreiben eine Antwort; die KI vergleicht mit der Musterlösung (zählt als Tutor-Frage).</span>
          {b.fragen.map((f, i) => {
            const aendern = (neu: Partial<typeof f>) => setze({ ...b, fragen: b.fragen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.fragen.length} setze={(x) => setze({ ...b, fragen: listeAendern(b.fragen, i, x) })} />
                <Textfeld kurz label={`Frage ${i + 1}`} wert={f.frage} setze={(frage) => aendern({ frage })} platzhalter="Erkläre in eigenen Worten, was Osmose ist." />
                <Textfeld kurz label="Musterlösung (was drin sein soll)" wert={f.muster} setze={(muster) => aendern({ muster })} />
              </div>
            );
          })}
          <Plus text="Frage" onClick={() => setze({ ...b, fragen: [...b.fragen, { frage: "", muster: "" }] })} />
        </>
      );
    case "vokabeln":
      return (
        <>
          <div className="formular-raster">
            {titel}
            <Zeile label="Sprache links" wert={b.links} setze={(links) => setze({ ...b, links })} platzhalter="Latein" />
            <Zeile label="Sprache rechts" wert={b.rechts} setze={(rechts) => setze({ ...b, rechts })} platzhalter="Deutsch" />
          </div>
          <span className="hilfe">Mehrere richtige Bedeutungen mit Komma trennen (z. B. „Haus, Heim“). Tipp: eine Liste einfügen – je Zeile „Wort = Bedeutung“.</span>
          <textarea
            className="eingabe kurz"
            rows={2}
            placeholder={"Einfügen: villa = Landhaus\nservus = Sklave"}
            aria-label="Vokabeln als Liste einfügen"
            onPaste={(e) => {
              const zeilen = e.clipboardData
                .getData("text")
                .split(/\r?\n/)
                .map((z) => z.split(/\s*(?:=|\t|;|–| - )\s*/))
                .filter((x) => x.length >= 2 && x[0].trim() && x[1].trim());
              if (!zeilen.length) return;
              e.preventDefault();
              const leer = b.paare.filter((p) => p.wort.trim() || p.bedeutung.trim());
              setze({ ...b, paare: [...leer, ...zeilen.map(([wort, ...rest]) => ({ wort: wort.trim().slice(0, 300), bedeutung: rest.join(" ").trim().slice(0, 500) }))].slice(0, 500) });
            }}
          />
          {b.paare.map((p, i) => (
            <div key={i} className="reihe" style={{ gap: 6 }}>
              <input className="eingabe klein-eingabe" value={p.wort} placeholder={b.links || "Wort"} onChange={(e) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, wort: e.target.value } : x)) })} />
              <input
                className="eingabe klein-eingabe"
                value={p.bedeutung}
                placeholder={b.rechts || "Bedeutung"}
                onChange={(e) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, bedeutung: e.target.value } : x)) })}
              />
              <button type="button" className="symbol-knopf" onClick={() => setze({ ...b, paare: b.paare.filter((_, j) => j !== i) })} title="entfernen">
                ✕
              </button>
            </div>
          ))}
          <Plus text="Vokabel" onClick={() => setze({ ...b, paare: [...b.paare, { wort: "", bedeutung: "" }] })} />
        </>
      );
    default:
      return null;
  }
}
