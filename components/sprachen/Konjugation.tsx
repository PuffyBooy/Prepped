"use client";
import { useState } from "react";
import { antwortPruefen, type SprachInfo, type Urteil } from "@/lib/sprachen";
import { Anhoeren } from "./VokabelAbfrage";
import type { VerbDaten } from "./typen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Konjugations-Trainer: Tabelle Person × Zeit mit Lücken. „Prüfen“ markiert Feld für Feld (richtig, Akzent fehlt,
 * falsch mit der richtigen Form) und zeigt zu Zeiten mit Fehlern die Regel in einem Satz.
 */
export default function Konjugation({ verb, sprache, fertig }: { verb: VerbDaten; sprache: SprachInfo | null; fertig: () => void }) {
  const [an, setAn] = useState<number[]>(() => verb.zeiten.map((_, i) => i).slice(0, 3));
  const [werte, setWerte] = useState<Record<string, string>>({});
  const [geprueft, setGeprueft] = useState<Record<string, Urteil | undefined> | null>(null);
  const t = TEXTE[useSprache()];
  const schluessel = (z: number, p: number) => `${z}:${p}`;
  const sichtbar = verb.zeiten.map((z, i) => ({ z, i })).filter(({ i }) => an.includes(i));
  const felder = sichtbar.flatMap(({ z, i }) => verb.personen.map((_, p) => ({ z: i, p, loesung: z.formen[p] ?? "" }))).filter((f) => f.loesung);

  const pruefen = () => {
    const aus: Record<string, Urteil | undefined> = {};
    for (const f of felder) {
      // Akzente: „fast“ – ohne Artikel, aber mit mehreren richtigen Formen (/ oder ;)
      aus[schluessel(f.z, f.p)] = antwortPruefen(werte[schluessel(f.z, f.p)] ?? "", f.loesung, { artikelOptional: true, sprache: sprache ? { ...sprache, artikel: [] } : null }).urteil;
    }
    setGeprueft(aus);
  };
  const richtig = geprueft ? Object.values(geprueft).filter((u) => u === "richtig").length : 0;
  const fast = geprueft ? Object.values(geprueft).filter((u) => u === "fast").length : 0;
  const mitFehler = geprueft ? sichtbar.filter(({ i }) => verb.personen.some((_, p) => geprueft[schluessel(i, p)] && geprueft[schluessel(i, p)] !== "richtig")) : [];

  return (
    <section className="sp-konjugation" data-verb={verb.verb}>
      <header className="sp-konj-kopf">
        <h3>
          <span lang={sprache?.stimme ?? undefined}>{verb.verb}</span> {verb.bedeutung && <span className="leise sp-bedeutung">{verb.bedeutung}</span>}
        </h3>
        <Anhoeren text={verb.verb} stimme={sprache?.stimme ?? null} />
        {geprueft && (
          <span className="abz" data-ergebnis>
            {richtig} / {felder.length}
          </span>
        )}
      </header>
      {verb.zeiten.length > 1 && (
        <div className="sp-chips" role="group" aria-label={t.zeiten}>
          {verb.zeiten.map((z, i) => (
            <button
              key={z.name}
              type="button"
              className={`sp-chip${an.includes(i) ? " an" : ""}`}
              aria-pressed={an.includes(i)}
              onClick={() => {
                setAn((a) => (a.includes(i) ? (a.length > 1 ? a.filter((x) => x !== i) : a) : [...a, i].sort((x, y) => x - y)));
                setGeprueft(null);
              }}
            >
              {z.name}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pruefen();
        }}
        className="stapel"
        style={{ gap: 12 }}
      >
        <div className="sp-tabelle-rahmen">
          <table className="sp-tabelle">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t.person}</span>
                </th>
                {sichtbar.map(({ z }) => (
                  <th key={z.name} scope="col">
                    {z.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {verb.personen.map((person, p) => (
                <tr key={person}>
                  <th scope="row">{person}</th>
                  {sichtbar.map(({ z, i }) => {
                    const k = schluessel(i, p);
                    const u = geprueft?.[k];
                    const loesung = z.formen[p] ?? "";
                    if (!loesung) return <td key={z.name} />;
                    return (
                      <td key={z.name} className={u ? `sp-feld-${u}` : undefined} data-feld={k}>
                        <input
                          className="sp-luecke"
                          value={werte[k] ?? ""}
                          onChange={(e) => {
                            setWerte((w) => ({ ...w, [k]: e.target.value }));
                            if (geprueft) setGeprueft((g) => (g ? { ...g, [k]: undefined } : g));
                          }}
                          aria-label={`${person}, ${z.name}`}
                          aria-invalid={u === "falsch" ? true : undefined}
                          lang={sprache?.stimme ?? undefined}
                          autoCapitalize="none"
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                        />
                        {u && u !== "richtig" && (
                          <span className="sp-korrektur">
                            {u === "fast" ? t.akzent : ""}
                            {loesung}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {geprueft && (
          <div className="stapel" style={{ gap: 8 }} role="status">
            <p className="sp-klein" style={{ margin: 0 }}>
              {richtig === felder.length ? t.allesRichtig : t.konjErgebnis(richtig, felder.length, fast)}
            </p>
            {mitFehler.map(({ z }) =>
              z.regel ? (
                <div key={z.name} className="sp-regel">
                  <b>{z.name}:</b> {z.regel}
                </div>
              ) : null,
            )}
          </div>
        )}
        <div className="reihe" style={{ gap: 8 }}>
          <button type="submit" className="knopf">
            {t.pruefen}
          </button>
          <button
            type="button"
            className="knopf geist"
            onClick={() => {
              setWerte({});
              setGeprueft(null);
            }}
          >
            {t.leeren}
          </button>
          <button type="button" className="knopf geist klein" style={{ marginLeft: "auto" }} onClick={fertig}>
            {t.zurueck}
          </button>
        </div>
      </form>
    </section>
  );
}
