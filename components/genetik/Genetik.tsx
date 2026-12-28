"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import {
  BASEN, BEISPIEL_GENE, MERKMALE, aminosaeureName, auswerten, codons, kreuzAufgabe, kreuzungsquadrat, mutationAuswerten, mutieren,
  phaenotyp, phaenotypText, transkribieren, uebersetzen, verhaeltnis, type Dominanz, type MutationErgebnis,
} from "@/lib/genetik";
import { GENETIK_TEXTE } from "./texte";

/**
 * Schalter genetik: zwei Bereiche – Kreuzen (Kreuzungsquadrat + kleine Aufgabe) und Mutieren (DNA ändern, mRNA und Eiweiß
 * sofort sehen). Alle Rechnungen stehen in lib/genetik.ts. Läuft nur im Browser, speichert nichts, braucht keine KI.
 */
export default function Genetik() {
  const t = GENETIK_TEXTE[useSprache()];
  const [reiter, setReiter] = useState<"kreuzen" | "mutieren">("kreuzen");
  return (
    <div className="gen stapel" style={{ gap: 14 }}>
      <div className="reihe" role="group" aria-label={t.reiter} style={{ gap: 8 }}>
        {(["kreuzen", "mutieren"] as const).map((r) => (
          <button key={r} type="button" className={`chip-link${reiter === r ? " an" : ""}`} aria-pressed={reiter === r} onClick={() => setReiter(r)} data-test={`genetik-reiter-${r}`}>
            {t[r]}
          </button>
        ))}
      </div>
      {reiter === "kreuzen" ? <Kreuzen /> : <Mutieren />}
    </div>
  );
}

const fmtProzent = (n: number, sprache: string) => new Intl.NumberFormat(sprache === "en" ? "en-GB" : "de-AT", { maximumFractionDigits: 2 }).format(n);

/** Zahl aus einem Eingabefeld (Komma oder Punkt) */
function zahl(s: string): number | null {
  const n = Number(s.trim().replace(",", ".").replace("%", ""));
  return s.trim() && Number.isFinite(n) ? n : null;
}

function Kreuzen() {
  const sprache = useSprache();
  const t = GENETIK_TEXTE[sprache];
  const [merkmale, setMerkmale] = useState<1 | 2>(1);
  const [dominanz, setDominanz] = useState<Dominanz>("vollstaendig");
  const [eltern1, setEltern1] = useState<string[]>(["Aa", "Bb"]);
  const [eltern2, setEltern2] = useState<string[]>(["Aa", "Bb"]);
  const [aufgabeNr, setAufgabeNr] = useState<number | null>(null);
  const [antwort, setAntwort] = useState("");
  const [stand, setStand] = useState<"offen" | "richtig" | "falsch" | "leer" | "keineZahl" | "loesung">("offen");

  const e1 = eltern1.slice(0, merkmale);
  const e2 = eltern2.slice(0, merkmale);
  const q = kreuzungsquadrat(e1, e2);
  const aus = auswerten(q, dominanz);
  const farbe = (g: string) => aus.phaenotypen.findIndex((p) => p.schluessel === phaenotyp(g, dominanz).join("-"));
  const aufgabe = aufgabeNr === null ? null : kreuzAufgabe(aufgabeNr, merkmale, dominanz);

  function aendern(eltern: 1 | 2, gen: number, wert: string) {
    (eltern === 1 ? setEltern1 : setEltern2)((alt) => alt.map((g, i) => (i === gen ? wert : g)));
    zuruecksetzenAufgabe();
  }
  function zuruecksetzenAufgabe() {
    setAufgabeNr(null);
    setAntwort("");
    setStand("offen");
  }
  function neueAufgabe() {
    const nr = (aufgabeNr ?? Math.floor(Math.random() * 100000)) + 1;
    const a = kreuzAufgabe(nr, merkmale, dominanz);
    setEltern1((alt) => alt.map((g, i) => a.eltern1[i] ?? g));
    setEltern2((alt) => alt.map((g, i) => a.eltern2[i] ?? g));
    setAufgabeNr(nr);
    setAntwort("");
    setStand("offen");
  }
  function pruefen() {
    if (!aufgabe) return;
    const n = zahl(antwort);
    if (!antwort.trim()) return setStand("leer");
    if (n === null) return setStand("keineZahl");
    setStand(Math.abs(n - aufgabe.prozent) < 0.05 ? "richtig" : "falsch");
  }

  return (
    <div className="stapel" style={{ gap: 14 }}>
      <section className="panel gen-einstellung" aria-label={t.eigeneKreuzung}>
        <div className="gen-gruppe">
          <b className="gen-label">{t.merkmale}</b>
          <div className="reihe" role="group" aria-label={t.merkmale} style={{ gap: 8 }}>
            {([1, 2] as const).map((m) => (
              <button key={m} type="button" className={`chip-link${merkmale === m ? " an" : ""}`} aria-pressed={merkmale === m} onClick={() => { setMerkmale(m); zuruecksetzenAufgabe(); }}>
                {m === 1 ? t.einMerkmal : t.zweiMerkmale}
              </button>
            ))}
          </div>
        </div>
        <div className="gen-gruppe">
          <b className="gen-label">{t.dominanzTitel}</b>
          <div className="reihe" role="group" aria-label={t.dominanzTitel} style={{ gap: 8 }}>
            {(["vollstaendig", "unvollstaendig"] as const).map((d) => (
              <button key={d} type="button" className={`chip-link${dominanz === d ? " an" : ""}`} aria-pressed={dominanz === d} onClick={() => { setDominanz(d); zuruecksetzenAufgabe(); }}>
                {t[d]}
              </button>
            ))}
          </div>
        </div>
        <div className="gen-eltern">
          {([1, 2] as const).map((nr) => (
            <fieldset key={nr} className="gen-feld">
              <legend>{t.elternteil(nr)}</legend>
              {MERKMALE.slice(0, merkmale).map((m, gen) => {
                const wert = (nr === 1 ? eltern1 : eltern2)[gen];
                const gross = m.gen;
                const klein = m.gen.toLowerCase();
                return (
                  <label key={m.gen} className="gen-wahl">
                    <span>{m.name}</span>
                    <select value={wert} aria-label={t.genotypVon(m.name, nr)} onChange={(e) => aendern(nr, gen, e.target.value)} data-test={`genetik-eltern${nr}-${gen}`}>
                      {[gross + gross, gross + klein, klein + klein].map((g) => (
                        <option key={g} value={g}>
                          {g} – {t.genotypName(g)}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </div>
      </section>

      <section className="panel stapel" style={{ gap: 10 }}>
        <h2 className="gen-h">{t.quadratTitel}</h2>
        <div className="gen-scroll">
          <table className="gen-quadrat" aria-label={t.quadratBeschr(e1.join(" "), e2.join(" "))} data-test="genetik-quadrat">
            <thead>
              <tr>
                <td className="gen-eck" />
                {q.spalten.map((s, i) => (
                  <th key={i} scope="col">{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.zellen.map((zeile, zi) => (
                <tr key={zi}>
                  <th scope="row">{q.zeilen[zi]}</th>
                  {zeile.map((g, si) => (
                    <td key={si} className={`gen-zelle gp${Math.max(0, farbe(g))}`}>{g}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="gen-kleiner">{t.gameten}: {q.spalten.join(", ")} / {q.zeilen.join(", ")}</p>
      </section>

      <section className="panel stapel" style={{ gap: 10 }} aria-live="polite">
        <h2 className="gen-h">{t.ergebnis}</h2>
        <div className="gen-ergebnis">
          <div>
            <b className="gen-label">{t.phaenotypen}</b>
            <ul className="gen-liste" data-test="genetik-phaenotypen">
              {aus.phaenotypen.map((p, i) => (
                <li key={p.schluessel}>
                  <span className={`gen-punkt gp${i}`} aria-hidden />
                  <span>{p.text}</span>
                  <b>{t.von(p.anzahl, aus.gesamt)} ({t.prozent(fmtProzent((p.anzahl / aus.gesamt) * 100, sprache))})</b>
                </li>
              ))}
            </ul>
            <p className="gen-kleiner">{t.verhaeltnis(verhaeltnis(aus.phaenotypen.map((p) => p.anzahl)))}</p>
          </div>
          <div>
            <b className="gen-label">{t.genotypen}</b>
            <ul className="gen-liste">
              {aus.genotypen.map((g) => (
                <li key={g.schluessel}>
                  <span className="gen-geno">{g.schluessel}</span>
                  <b>{t.von(g.anzahl, aus.gesamt)}</b>
                </li>
              ))}
            </ul>
            <p className="gen-kleiner">{t.verhaeltnis(verhaeltnis(aus.genotypen.map((g) => g.anzahl)))}</p>
          </div>
        </div>
      </section>

      <section className="panel stapel" style={{ gap: 10 }}>
        <div className="reihe" style={{ justifyContent: "space-between", gap: 10 }}>
          <h2 className="gen-h">{t.aufgabeTitel}</h2>
          <button type="button" className="knopf geist klein" onClick={neueAufgabe} data-test="genetik-aufgabe-neu">
            {t.aufgabeNeu}
          </button>
        </div>
        {aufgabe && (
          <form
            className="stapel"
            style={{ gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              pruefen();
            }}
          >
            <p><b>{t.aufgabeFrage(phaenotypText(aufgabe.gesucht))}</b></p>
            <p className="gen-kleiner">{t.aufgabeHinweis}</p>
            <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
              <label className="gen-wahl">
                <span>{t.antwort}</span>
                <input inputMode="decimal" value={antwort} onChange={(e) => { setAntwort(e.target.value); setStand("offen"); }} data-test="genetik-antwort" />
              </label>
              <button type="submit" className="knopf klein" data-test="genetik-pruefen">{t.pruefen}</button>
              <button type="button" className="knopf geist klein" onClick={() => setStand("loesung")}>{t.loesungZeigen}</button>
            </div>
            <p role="status" data-test="genetik-rueckmeldung" className={stand === "richtig" ? "gen-gut" : undefined}>
              {stand === "richtig" && t.richtig}
              {stand === "falsch" && t.falsch}
              {stand === "leer" && t.leer}
              {stand === "keineZahl" && t.keineZahl}
              {stand === "loesung" && t.loesung(aufgabe.zaehler, aufgabe.nenner, fmtProzent(aufgabe.prozent, sprache))}
            </p>
          </form>
        )}
      </section>
    </div>
  );
}

const ZIELE: MutationErgebnis[] = ["stumm", "nonsense", "raster"];

function Mutieren() {
  const t = GENETIK_TEXTE[useSprache()];
  const [geneNr, setGeneNr] = useState(0);
  const original = BEISPIEL_GENE[geneNr].matrize;
  const [matrize, setMatrize] = useState<string>(original);
  const [sel, setSel] = useState<number | null>(null);
  const [geschafft, setGeschafft] = useState<MutationErgebnis[]>([]);

  const alt = { mrna: transkribieren(original), kette: uebersetzen(transkribieren(original)) };
  const neu = mutationAuswerten(original, matrize);
  const text = t.ergebnisse[neu.ergebnis];

  function anwenden(neueMatrize: string, neueSel: number | null) {
    setMatrize(neueMatrize);
    setSel(neueSel === null ? null : Math.min(neueSel, Math.max(0, neueMatrize.length - 1)));
    const erg = mutationAuswerten(original, neueMatrize).ergebnis;
    if (ZIELE.includes(erg)) setGeschafft((g) => (g.includes(erg) ? g : [...g, erg]));
  }
  function gen(nr: number) {
    setGeneNr(nr);
    setMatrize(BEISPIEL_GENE[nr].matrize);
    setSel(null);
    setGeschafft([]);
  }

  const dnaGruppen: { start: number; basen: string }[] = [];
  for (let i = 0; i < matrize.length; i += 3) dnaGruppen.push({ start: i, basen: matrize.slice(i, i + 3) });
  const neuCodons = codons(neu.mrna);
  const altCodons = codons(alt.mrna);
  const neuKette = [...neu.kette];
  const altKette = [...alt.kette];

  return (
    <div className="stapel" style={{ gap: 14 }}>
      <section className="panel stapel" style={{ gap: 10 }}>
        <div className="reihe" style={{ gap: 8 }} role="group" aria-label={t.geneAuswahl}>
          {BEISPIEL_GENE.map((g, i) => (
            <button key={g.id} type="button" className={`chip-link${geneNr === i ? " an" : ""}`} aria-pressed={geneNr === i} onClick={() => gen(i)}>
              {t.gen} {i + 1}
            </button>
          ))}
        </div>

        <div className="stapel" style={{ gap: 6 }}>
          <b className="gen-label">{t.matrize}</b>
          <p className="gen-kleiner">{t.matrizeHilf}</p>
          <div className="gen-dna" role="group" aria-label={t.matrize} data-test="genetik-dna">
            {dnaGruppen.map((gr) => (
              <span key={gr.start} className="gen-triplett">
                {[...gr.basen].map((b, k) => {
                  const i = gr.start + k;
                  const anders = matrize.length === original.length && b !== original[i];
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`gen-base${sel === i ? " gewaehlt" : ""}${anders ? " anders" : ""}`}
                      aria-pressed={sel === i}
                      aria-label={t.gewaehlt(i + 1, b)}
                      onClick={() => setSel(sel === i ? null : i)}
                      data-base={b}
                    >
                      {b}
                    </button>
                  );
                })}
              </span>
            ))}
          </div>
        </div>

        <div className="gen-aktionen" aria-live="polite">
          {sel === null ? (
            <p className="gen-kleiner">{t.nichtsGewaehlt}</p>
          ) : (
            <>
              <div className="gen-aktion">
                <span className="gen-label">{t.ersetzen}</span>
                {BASEN.map((b) => (
                  <button key={b} type="button" className="knopf geist klein" title={t.basenName[b]} aria-label={`${t.ersetzen} ${t.basenKnopf(b)}`} onClick={() => anwenden(mutieren(matrize, "ersatz", sel, b), sel)} data-test={`genetik-ersetzen-${b}`}>
                    {b}
                  </button>
                ))}
              </div>
              <div className="gen-aktion">
                <span className="gen-label">{t.einfuegen}</span>
                {BASEN.map((b) => (
                  <button key={b} type="button" className="knopf geist klein" title={t.basenName[b]} aria-label={`${t.einfuegen} ${t.basenKnopf(b)}`} onClick={() => anwenden(mutieren(matrize, "einfuegen", sel, b), sel + 1)} data-test={`genetik-einfuegen-${b}`}>
                    {b}
                  </button>
                ))}
              </div>
              <div className="gen-aktion">
                <button type="button" className="knopf geist klein" onClick={() => anwenden(mutieren(matrize, "loeschen", sel), sel)} data-test="genetik-loeschen">
                  {t.loeschen}
                </button>
              </div>
            </>
          )}
          <div className="gen-aktion">
            <button type="button" className="knopf geist klein" onClick={() => { setMatrize(original); setSel(null); }} disabled={matrize === original} data-test="genetik-zurueck">
              {t.zuruecksetzen}
            </button>
          </div>
        </div>
      </section>

      <section className="panel stapel" style={{ gap: 10 }}>
        <div className="gen-vergleich">
          <Zeile titel={`${t.vorher} · ${t.mrna}`} codons={altCodons} vergleich={null} />
          <Zeile titel={`${t.vorher} · ${t.protein}`} aminos={altKette} vergleich={null} />
          <Zeile titel={`${t.nachher} · ${t.mrna}`} codons={neuCodons} vergleich={altCodons} />
          <Zeile titel={`${t.nachher} · ${t.protein}`} aminos={neuKette} vergleich={altKette} />
        </div>
        <div className="gen-urteil" role="status" aria-live="polite" data-ergebnis={neu.ergebnis} data-test="genetik-urteil">
          <b>{text.name}</b>
          <p>{text.text}</p>
          {neu.ersteAbweichung >= 0 && <p className="gen-kleiner">{t.ersteAbweichung(neu.ersteAbweichung + 1)}</p>}
          {neu.ergebnis === "gleich" && <p className="gen-kleiner">{t.kodonTipp}</p>}
        </div>
      </section>

      <section className="panel stapel" style={{ gap: 8 }}>
        <h2 className="gen-h">{t.aufgabenMutTitel}</h2>
        <ul className="gen-ziele">
          {ZIELE.map((z) => (
            <li key={z} data-ziel={z} data-erledigt={geschafft.includes(z) ? "ja" : "nein"}>
              <span className="gen-haken" aria-hidden>{geschafft.includes(z) ? "✓" : ""}</span>
              <span>{t.aufgabenMut[z as "stumm" | "nonsense" | "raster"]}</span>
              <span className="gen-kleiner">{geschafft.includes(z) ? t.geschafft : t.offen}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Zeile({ titel, codons: cs, aminos, vergleich }: { titel: string; codons?: string[]; aminos?: string[]; vergleich: string[] | null }) {
  const t = GENETIK_TEXTE[useSprache()];
  const liste = cs ?? aminos ?? [];
  return (
    <div className="gen-zeile">
      <span className="gen-label">{titel}</span>
      <div className="gen-kette">
        {liste.map((x, i) => {
          const anders = vergleich !== null && vergleich[i] !== x;
          if (aminos) {
            const a = aminosaeureName(x);
            return (
              <span key={i} className={`gen-chip${anders ? " anders" : ""}${x === "*" ? " stopp" : ""}`} title={a.name}>
                {x === "*" ? t.stoppWort : a.kurz}
              </span>
            );
          }
          return (
            <span key={i} className={`gen-chip mono${anders ? " anders" : ""}`}>
              {x}
            </span>
          );
        })}
        {vergleich !== null && liste.length < vergleich.length && <span className="gen-chip fehlt">{t.fehlt}</span>}
      </div>
    </div>
  );
}
