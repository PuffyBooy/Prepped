"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { zeitLesen, zeitText } from "@/lib/zeitmarken";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import BloeckeAnzeige, { type MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { CodeAn, DatenbankAn } from "@/components/bloecke/code-kontext";
import { BLOCK_TYPEN, istFaecherTyp, istPhysikTyp, MATHE_TYPEN, KASTEN_ARTEN, KASTEN_NAME, leererBlock, neueId, videoLinkLesen, webLinkLesen, type Block, type BlockTyp, BILDER_TYPEN } from "@/lib/bloecke";
import { listeAendern, ListenKnoepfe, Textfeld, Zeile } from "./EditorTeile";
import UebungFelder, { TippFelder } from "./UebungFelder";
import { useFaecherAn } from "@/components/bloecke/faecher-kontext";
import { auftragAbfragen, auftragErledigt, kiSeiteAendernAktion, seiteLoeschenAktion, seiteSpeichernAktion, versionHolenAktion, vorschlagSchickenAktion } from "../../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE as BLOCK_TEXTE } from "@/components/bloecke/texte";
import { TEXTE } from "./texte";

export type EditorMaterial = MaterialInfo & { url: string; kiLesbar: boolean };
type Werte = { titel: string; beschreibung: string; ordner: string; sichtbar: boolean; bloecke: Block[] };
type Props = {
  seiteId: number;
  themaId: string;
  slug: string;
  start: Werte;
  material: EditorMaterial[];
  versionen: { id: number; text: string }[];
  ordnerVorschlaege: string[];
  ki: { aktiv: boolean; grund: string };
  laufenderAuftrag: number | null;
  /** allgemeiner Stoff, den die Lehrkraft nicht selbst ändern darf: Speichern schickt einen Vorschlag an den Admin */
  vorschlag?: boolean;
  /** Schalter code_feld: Baustein „Code ausführen“ in der Auswahl (vorhandene bleiben ohne Schalter bearbeitbar) */
  code?: boolean;
  /** Schalter sql_uebung / er_diagramm: Bausteine „SQL-Übung“ und „ER-Diagramm“ in der Auswahl */
  sql?: boolean;
  er?: boolean;
};

/** Der Baukasten-Editor: Bausteine bearbeiten, verschieben, Vorschau, mit KI ändern, frühere Fassungen. */
export default function Editor(p: Props) {
  const tx = TEXTE[useSprache()];
  const te = tx.editor;
  const mt = useMeldung();
  const router = useRouter();
  const [w, setW] = useState<Werte>(p.start);
  const [geaendert, setGeaendert] = useState(false);
  const [vorschau, setVorschau] = useState(true);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [speichert, starten] = useTransition();
  const materialNachId = Object.fromEntries(p.material.map((m) => [m.id, m]));

  const aendern = useCallback((neu: Partial<Werte>) => {
    setW((alt) => ({ ...alt, ...neu }));
    setGeaendert(true);
    setMeldung(null);
  }, []);
  const blockSetzen = (i: number, b: Block) => aendern({ bloecke: w.bloecke.map((x, j) => (j === i ? b : x)) });
  const einfuegen = (i: number, typ: BlockTyp) => {
    const neu = [...w.bloecke];
    neu.splice(i, 0, leererBlock(typ));
    aendern({ bloecke: neu });
  };
  const verschieben = (i: number, r: -1 | 1) => {
    const j = i + r;
    if (j < 0 || j >= w.bloecke.length) return;
    const neu = [...w.bloecke];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    aendern({ bloecke: neu });
  };
  const entfernen = (i: number) => aendern({ bloecke: w.bloecke.filter((_, j) => j !== i) });
  const kopieren = (i: number) => {
    const neu = [...w.bloecke];
    neu.splice(i + 1, 0, { ...structuredClone(w.bloecke[i]), id: neueId() });
    aendern({ bloecke: neu });
  };

  const speichern = useCallback(
    (werte: Werte = w, ki = false) =>
      starten(async () => {
        if (p.vorschlag) {
          const notiz = window.prompt(te.notiz) ?? "";
          const v = await vorschlagSchickenAktion(p.seiteId, werte, notiz);
          setMeldung(v);
          if (v.ok) setGeaendert(false);
          return;
        }
        const r = await seiteSpeichernAktion(p.seiteId, werte, ki);
        setMeldung(r);
        if (r.ok) {
          setGeaendert(false);
          router.refresh();
        }
      }),
    [w, p.seiteId, p.vorschlag, router, te],
  );

  // Strg+S speichert, beim Verlassen mit ungespeicherten Änderungen nachfragen
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        speichern();
      }
    };
    const weg = (e: BeforeUnloadEvent) => {
      if (geaendert) e.preventDefault();
    };
    window.addEventListener("keydown", taste);
    window.addEventListener("beforeunload", weg);
    return () => {
      window.removeEventListener("keydown", taste);
      window.removeEventListener("beforeunload", weg);
    };
  }, [speichern, geaendert]);

  return (
    <div className="stapel">
      <div className="bk-leiste">
        <button className="knopf klein" type="button" onClick={() => speichern()} disabled={speichert || !geaendert}>
          {p.vorschlag ? (speichert ? te.schickt : te.alsVorschlag) : speichert ? te.speichert : geaendert ? te.speichern : te.gespeichert}
        </button>
        {!p.vorschlag && (
          <label className="haken klein" title={te.freigabeHilfe}>
            <input type="checkbox" checked={w.sichtbar} onChange={(e) => aendern({ sichtbar: e.target.checked })} /> {te.freigegeben}
          </label>
        )}
        <label className="haken klein">
          <input type="checkbox" checked={vorschau} onChange={(e) => setVorschau(e.target.checked)} /> {te.vorschau}
        </label>
        {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{mt(meldung.text)}</span>}
        <span className="platz" />
        {p.start.sichtbar && (
          <Link className="knopf geist klein" href={`/${p.themaId}/${p.slug}`}>
            {te.ansehen}
          </Link>
        )}
      </div>

      {p.vorschlag && (
        <p className="meldung klein">
          {te.allgemein}
        </p>
      )}

      {!p.vorschlag && <KiAendern seiteId={p.seiteId} ki={p.ki} material={p.material} laufend={p.laufenderAuftrag} materialien={materialNachId} geaendert={geaendert} onUebernehmen={(neu) => {
        const werte = { ...w, ...neu };
        setW(werte);
        speichern(werte, true);
      }} />}

      <div className={`bk-editor${vorschau ? " mit-vorschau" : ""}`}>
        <div className="stapel" style={{ gap: 10 }}>
          <div className="panel stapel" style={{ gap: 10 }}>
            <div className="formular-raster">
              <div className="feld">
                <label htmlFor="e-titel">{te.titel}</label>
                <input className="eingabe" id="e-titel" value={w.titel} maxLength={120} onChange={(e) => aendern({ titel: e.target.value })} />
              </div>
              <div className="feld">
                <label htmlFor="e-ordner">{te.ordner}</label>
                <input className="eingabe" id="e-ordner" value={w.ordner} maxLength={40} list="e-ordner-liste" onChange={(e) => aendern({ ordner: e.target.value })} />
                <datalist id="e-ordner-liste">
                  {p.ordnerVorschlaege.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="feld">
              <label htmlFor="e-beschreibung">{te.beschreibung}</label>
              <input className="eingabe" id="e-beschreibung" value={w.beschreibung} maxLength={300} onChange={(e) => aendern({ beschreibung: e.target.value })} />
            </div>
          </div>

          <Einfuegen code={p.code} sql={p.sql} er={p.er} onWahl={(t) => einfuegen(0, t)} />
          {w.bloecke.map((b, i) => (
            <div key={b.id} className="stapel" style={{ gap: 10 }}>
              <div className="bk-block">
                <header>
                  <b>{tx.bloecke[b.typ]?.name ?? BLOCK_TYPEN.find((t) => t.typ === b.typ)?.name}</b>
                  <button type="button" className="symbol-knopf" title={tx.nachOben} disabled={i === 0} onClick={() => verschieben(i, -1)}>
                    ↑
                  </button>
                  <button type="button" className="symbol-knopf" title={tx.nachUnten} disabled={i === w.bloecke.length - 1} onClick={() => verschieben(i, 1)}>
                    ↓
                  </button>
                  <button type="button" className="symbol-knopf" title={te.verdoppeln} onClick={() => kopieren(i)}>
                    ⧉
                  </button>
                  <button type="button" className="symbol-knopf" title={tx.entfernen} onClick={() => confirm(te.entfernenFrage) && entfernen(i)}>
                    ✕
                  </button>
                </header>
                <BlockFelder b={b} setze={(neu) => blockSetzen(i, neu)} material={p.material} />
              </div>
              <Einfuegen code={p.code} sql={p.sql} er={p.er} onWahl={(t) => einfuegen(i + 1, t)} />
            </div>
          ))}
          <p className="leise klein">
            {te.format}
          </p>
        </div>
        {vorschau && (
          <div className="bk-vorschau" aria-label={te.vorschau}>
            <h1 style={{ fontSize: 24, marginTop: 0 }}>{w.titel}</h1>
            <CodeAn an={!!p.code}>
              <DatenbankAn sql={!!p.sql} er={!!p.er}>
                <BloeckeAnzeige bloecke={w.bloecke} materialien={materialNachId} />
              </DatenbankAn>
            </CodeAn>
          </div>
        )}
      </div>

      <details className="panel">
        <summary>
          <b>{te.fassungen}</b> <span className="leise klein">({p.versionen.length})</span>
        </summary>
        {p.versionen.length === 0 ? (
          <p className="leise klein">{te.keineFassungen}</p>
        ) : (
          <ul className="seiten-liste" style={{ marginTop: 10 }}>
            {p.versionen.map((v) => (
              <li key={v.id}>
                <span className="titel klein">{v.text}</span>
                <button
                  type="button"
                  className="knopf geist klein"
                  onClick={async () => {
                    const alt = await versionHolenAktion(p.seiteId, v.id);
                    if (alt) {
                      aendern({ titel: alt.titel, bloecke: alt.bloecke });
                      setMeldung({ ok: true, text: te.geladen });
                    }
                  }}
                >
                  {te.zurueckholen}
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>

      <div className="reihe">
        <button
          type="button"
          className="knopf warn klein"
          onClick={() => {
            if (confirm(te.loeschenFrage(w.titel))) starten(() => seiteLoeschenAktion(p.seiteId).then(() => undefined));
          }}
        >
          {te.loeschen}
        </button>
      </div>
    </div>
  );
}

function Einfuegen({ onWahl, code = false, sql = false, er = false }: { onWahl: (t: BlockTyp) => void; code?: boolean; sql?: boolean; er?: boolean }) {
  // Etappe 13: Fach-Bausteine nur mit Schalter faecher_bausteine
  const faecher = useFaecherAn();
  const tx = TEXTE[useSprache()];
  return (
    <div className="bk-einfuegen">
      <Auswahl
        className="eingabe"
        value=""
        aria-label={tx.editor.einfuegen}
        onChange={(e) => {
          if (e.target.value) onWahl(e.target.value as BlockTyp);
        }}
      >
        <option value="">{tx.editor.einfuegenWahl}</option>
        {/* Schalter code_feld: „Code ausführen“ nur mit Schalter */}
        {/* Etappe 12: die Mathe-Bausteine (und Simulation, Karte, Begriffsnetz) gibt es nur im neuen Baukasten; Etappe 13: Fach-Bausteine nur mit Schalter */}
        {BLOCK_TYPEN.filter((t) => !MATHE_TYPEN.includes(t.typ) && t.typ !== "simulation" && !istPhysikTyp(t.typ) && t.typ !== "molekuel" && t.typ !== "reaktionsgleichung" && t.typ !== "karte" && t.typ !== "begriffsnetz" && !BILDER_TYPEN.includes(t.typ) && (faecher || !istFaecherTyp(t.typ)) && (code || t.typ !== "code") && (sql || t.typ !== "sql") && (er || t.typ !== "er")).map((t) => (
          <option key={t.typ} value={t.typ}>
            {tx.bloecke[t.typ]?.name ?? t.name} – {tx.bloecke[t.typ]?.hilfe ?? t.hilfe}
          </option>
        ))}
      </Auswahl>
    </div>
  );
}

function MaterialWahl({ wert, setze, material, filter, leer }: { wert: number; setze: (id: number) => void; material: EditorMaterial[]; filter: (m: EditorMaterial) => boolean; leer: string }) {
  const tf = TEXTE[useSprache()].felder;
  const passend = material.filter(filter);
  return (
    <label className="feld">
      <span className="hilfe">{tf.material}</span>
      <Auswahl className="eingabe" value={wert || ""} onChange={(e) => setze(Number(e.target.value))}>
        <option value="">{passend.length ? tf.auswaehlen : leer}</option>
        {passend.map((m) => (
          <option key={m.id} value={m.id}>
            {m.titel} ({m.dateiname || m.url})
          </option>
        ))}
      </Auswahl>
    </label>
  );
}

function BlockFelder({ b, setze, material }: { b: Block; setze: (b: Block) => void; material: EditorMaterial[] }) {
  const sprache = useSprache();
  const tx = TEXTE[sprache];
  const tf = tx.felder;
  const kastenName = BLOCK_TEXTE[sprache].kasten;
  switch (b.typ) {
    case "ueberschrift":
      return <Zeile label={tf.ueberschrift} wert={b.text} setze={(text) => setze({ ...b, text })} />;
    case "text":
      return <Textfeld label={tf.text} wert={b.md} setze={(md) => setze({ ...b, md })} />;
    case "kasten":
      return (
        <>
          <div className="formular-raster">
            <label className="feld">
              <span className="hilfe">{tf.art}</span>
              <Auswahl className="eingabe" value={b.art} onChange={(e) => setze({ ...b, art: e.target.value as (typeof KASTEN_ARTEN)[number] })}>
                {KASTEN_ARTEN.map((a) => (
                  <option key={a} value={a}>
                    {kastenName[a] ?? KASTEN_NAME[a]}
                  </option>
                ))}
              </Auswahl>
            </label>
            <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          </div>
          <Textfeld label={tf.inhalt} wert={b.md} setze={(md) => setze({ ...b, md })} />
        </>
      );
    case "lernkarten":
      return (
        <>
          <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          {b.karten.map((k, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.karten.length} setze={(a) => setze({ ...b, karten: listeAendern(b.karten, i, a) })} />
              <Textfeld kurz label={tf.vorderseite(i + 1)} wert={k.vorne} setze={(vorne) => setze({ ...b, karten: b.karten.map((x, j) => (j === i ? { ...x, vorne } : x)) })} />
              <Textfeld kurz label={tf.rueckseite} wert={k.hinten} setze={(hinten) => setze({ ...b, karten: b.karten.map((x, j) => (j === i ? { ...x, hinten } : x)) })} />
            </div>
          ))}
          <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setze({ ...b, karten: [...b.karten, { vorne: "", hinten: "" }] })}>
            {tf.karte}
          </button>
        </>
      );
    case "quiz":
      return (
        <>
          <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          {b.fragen.map((f, i) => {
            const frageSetzen = (neu: Partial<typeof f>) => setze({ ...b, fragen: b.fragen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.fragen.length} setze={(a) => setze({ ...b, fragen: listeAendern(b.fragen, i, a) })} />
                <Textfeld kurz label={tf.frage(i + 1)} wert={f.frage} setze={(frage) => frageSetzen({ frage })} />
                {f.antworten.map((a, j) => (
                  <div key={j} className="reihe" style={{ gap: 6 }}>
                    <input type="radio" name={`richtig-${b.id}-${i}`} checked={f.richtig === j} onChange={() => frageSetzen({ richtig: j })} aria-label={tf.richtig} title={tf.richtig} />
                    <input
                      className="eingabe klein-eingabe"
                      value={a}
                      placeholder={tf.antwort(String.fromCharCode(65 + j))}
                      onChange={(e) => frageSetzen({ antworten: f.antworten.map((x, k) => (k === j ? e.target.value : x)) })}
                    />
                    <button
                      type="button"
                      className="symbol-knopf"
                      disabled={f.antworten.length <= 2}
                      onClick={() => frageSetzen({ antworten: f.antworten.filter((_, k) => k !== j), richtig: f.richtig >= j && f.richtig > 0 ? f.richtig - 1 : f.richtig })}
                      title={tf.antwortEntfernen}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {f.antworten.length < 8 && (
                  <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => frageSetzen({ antworten: [...f.antworten, ""] })}>
                    {tf.antwortPlus}
                  </button>
                )}
                <Textfeld kurz label={tf.erklaerungAuswerten} wert={f.erklaerung} setze={(erklaerung) => frageSetzen({ erklaerung })} />
              </div>
            );
          })}
          <button
            type="button"
            className="knopf geist klein"
            style={{ justifySelf: "start" }}
            onClick={() => setze({ ...b, fragen: [...b.fragen, { frage: "", antworten: ["", ""], richtig: 0, erklaerung: "" }] })}
          >
            {tf.fragePlus}
          </button>
        </>
      );
    case "aufgaben":
      return (
        <>
          <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          {b.aufgaben.map((a, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.aufgaben.length} setze={(x) => setze({ ...b, aufgaben: listeAendern(b.aufgaben, i, x) })} />
              <Textfeld kurz label={tf.aufgabe(i + 1)} wert={a.frage} setze={(frage) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, frage } : x)) })} />
              <Textfeld kurz label={tf.loesung} wert={a.loesung} setze={(loesung) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, loesung } : x)) })} />
              <TippFelder tipps={a.tipps} setze={(tipps) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, tipps } : x)) })} />
            </div>
          ))}
          <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => setze({ ...b, aufgaben: [...b.aufgaben, { frage: "", loesung: "" }] })}>
            {tf.aufgabePlus}
          </button>
        </>
      );
    case "bild":
      return (
        <>
          <MaterialWahl wert={b.materialId} setze={(materialId) => setze({ ...b, materialId })} material={material} filter={(m) => /^image\/(jpeg|png|webp|gif)/.test(m.typ)} leer={tf.keineBilder} />
          <Zeile label={tf.bildunterschrift} wert={b.beschriftung} setze={(beschriftung) => setze({ ...b, beschriftung })} />
        </>
      );
    case "video-stelle": {
      const videos = material.filter((m) => m.art === "video" || (m.art === "link" && videoLinkLesen(m.url ?? "")));
      return (
        <>
          <label className="feld">
            <span className="hilfe">{tf.videoAusMaterial}</span>
            <Auswahl className="eingabe" value={b.materialId ? String(b.materialId) : ""} onChange={(e) => setze({ ...b, materialId: Number(e.target.value) || 0 })}>
              <option value="">{tf.videoWaehlen}</option>
              {videos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.titel}
                </option>
              ))}
            </Auswahl>
          </label>
          <ZeitZeile start={b.start} setze={(start) => setze({ ...b, start })} />
          <Zeile label={tf.worum} wert={b.titel} setze={(titel) => setze({ ...b, titel })} platzhalter={tf.worumPlatzhalter} />
        </>
      );
    }
    case "video": {
      const linkOk = !b.url || videoLinkLesen(b.url);
      return (
        <>
          <label className="feld">
            <span className="hilfe">{tf.videoOderLink}</span>
            <Auswahl
              className="eingabe"
              value={b.materialId ? `m${b.materialId}` : ""}
              onChange={(e) => {
                const id = Number(e.target.value.slice(1));
                const m = material.find((x) => x.id === id);
                if (!m) setze({ ...b, materialId: null });
                else if (m.art === "link") setze({ ...b, materialId: null, url: m.url, titel: b.titel || m.titel });
                else setze({ ...b, materialId: m.id, url: "", titel: b.titel || m.titel });
              }}
            >
              <option value="">{tf.linkUnten}</option>
              {material
                .filter((m) => m.art === "video" || (m.art === "link" && videoLinkLesen(m.url ?? "")))
                .map((m) => (
                  <option key={m.id} value={`m${m.id}`}>
                    {m.titel}
                  </option>
                ))}
            </Auswahl>
          </label>
          {!b.materialId && <Zeile label={tf.videoLink} wert={b.url} setze={(url) => setze({ ...b, url })} platzhalter="https://www.youtube.com/watch?v=…" />}
          {!linkOk && <span className="meldung fehler klein">{tf.keinVideoLink}</span>}
          <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
        </>
      );
    }
    case "datei":
      return (
        <>
          <MaterialWahl wert={b.materialId} setze={(materialId) => setze({ ...b, materialId })} material={material} filter={(m) => m.art !== "link"} leer={tf.keinMaterial} />
          <Zeile label={tf.anzeigename} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          {material.find((m) => m.id === b.materialId)?.typ === "application/pdf" && (
            <label className="haken">
              <input type="checkbox" checked={Boolean(b.anzeigen)} onChange={(e) => setze({ ...b, anzeigen: e.target.checked || undefined })} /> {tf.pdfZeigen}
            </label>
          )}
        </>
      );
    case "link": {
      const gespeichert = material.filter((m) => m.art === "link" && !videoLinkLesen(m.url ?? ""));
      const ok = !b.url || webLinkLesen(b.url);
      return (
        <>
          {gespeichert.length > 0 && (
            <label className="feld">
              <span className="hilfe">{tf.gespeicherterLink}</span>
              <Auswahl
                className="eingabe"
                value=""
                onChange={(e) => {
                  const m = gespeichert.find((x) => x.id === Number(e.target.value));
                  if (m) setze({ ...b, url: m.url ?? "", titel: b.titel || m.titel });
                }}
              >
                <option value="">{tf.auswaehlenOderUnten}</option>
                {gespeichert.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.titel}
                  </option>
                ))}
              </Auswahl>
            </label>
          )}
          <Zeile label={tf.adresse} wert={b.url} setze={(url) => setze({ ...b, url })} platzhalter="https://share.goodnotes.com/s/…" />
          {!ok && <span className="meldung fehler klein">{tf.keinLink}</span>}
          <Zeile label={tx.titelOptional} wert={b.titel} setze={(titel) => setze({ ...b, titel })} />
          <Zeile label={tf.kurzeBeschreibung} wert={b.text} setze={(text) => setze({ ...b, text })} platzhalter={tf.linkPlatzhalter} />
        </>
      );
    }
    default:
      // die Übungen (Lückentext, Zuordnen, Rechnen …)
      return <UebungFelder b={b} setze={setze} />;
  }
}

/** „Mit KI ändern“: Auftrag schreiben, Vorschlag ansehen, übernehmen oder verwerfen */
function KiAendern({
  seiteId,
  ki,
  material,
  laufend,
  materialien,
  geaendert,
  onUebernehmen,
}: {
  seiteId: number;
  ki: { aktiv: boolean; grund: string };
  material: EditorMaterial[];
  laufend: number | null;
  materialien: Record<number, MaterialInfo>;
  geaendert: boolean;
  onUebernehmen: (w: { titel: string; bloecke: Block[] }) => void;
}) {
  const tx = TEXTE[useSprache()];
  const tk = tx.ki;
  const mt = useMeldung();
  const [offen, setOffen] = useState(laufend !== null);
  const [auftrag, setAuftrag] = useState("");
  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [auftragId, setAuftragId] = useState<number | null>(laufend);
  const [stand, setStand] = useState<Awaited<ReturnType<typeof auftragAbfragen>>>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();

  useEffect(() => {
    if (!auftragId) return;
    let aus = false;
    const fragen = async () => {
      const s = await auftragAbfragen(auftragId);
      if (aus) return;
      setStand(s);
      if (s && (s.status === "wartet" || s.status === "laeuft")) setTimeout(fragen, 3000);
    };
    fragen();
    return () => {
      aus = true;
    };
  }, [auftragId]);

  const lesbar = material.filter((m) => m.kiLesbar);
  const busy = stand?.status === "wartet" || stand?.status === "laeuft" || (auftragId !== null && stand === null);

  if (!offen)
    return (
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} onClick={() => setOffen(true)}>
        {tk.aendern}
      </button>
    );
  return (
    <section className="panel stapel" style={{ gap: 10 }}>
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <h2 style={{ fontSize: 18, margin: 0 }}>{tk.aendern}</h2>
        <button type="button" className="knopf geist klein" onClick={() => setOffen(false)}>
          {tk.schliessen}
        </button>
      </div>
      {!ki.aktiv ? (
        <p className="meldung fehler klein">{mt(ki.grund)}</p>
      ) : busy ? (
        <div className="ki-status" role="status">
          <span className="dreher" aria-hidden /> {tk.arbeitet}
        </div>
      ) : stand?.status === "fertig" && stand.ergebnis ? (
        <div className="stapel" style={{ gap: 10 }}>
          <p className="meldung ok klein">{tk.vorschlag}</p>
          {stand.ergebnis.hinweis && <p className="klein">💬 {stand.ergebnis.hinweis}</p>}
          <div className="bk-vorschau" style={{ maxHeight: 520, overflow: "auto" }}>
            <h1 style={{ fontSize: 22, marginTop: 0 }}>{stand.ergebnis.titel}</h1>
            <BloeckeAnzeige bloecke={stand.ergebnis.bloecke} materialien={materialien} />
          </div>
          {geaendert && <p className="leise klein">{tk.achtung}</p>}
          <div className="reihe">
            <button
              type="button"
              className="knopf"
              onClick={() => {
                onUebernehmen({ titel: stand.ergebnis!.titel, bloecke: stand.ergebnis!.bloecke });
                starten(() => auftragErledigt(auftragId!, true));
                setAuftragId(null);
                setStand(null);
                setOffen(false);
              }}
            >
              {tk.uebernehmen}
            </button>
            <button
              type="button"
              className="knopf geist"
              onClick={() => {
                starten(() => auftragErledigt(auftragId!, false));
                setAuftragId(null);
                setStand(null);
              }}
            >
              {tk.verwerfen}
            </button>
          </div>
        </div>
      ) : (
        <div className="stapel" style={{ gap: 10 }}>
          {stand?.status === "fehler" && <p className="meldung fehler klein">{mt(stand.fehler)}</p>}
          <textarea
            className="eingabe"
            rows={3}
            value={auftrag}
            maxLength={4000}
            onChange={(e) => setAuftrag(e.target.value)}
            placeholder={tk.platzhalter}
          />
          {lesbar.length > 0 && (
            <details>
              <summary className="klein">{tk.material(gewaehlt.length)}</summary>
              <div className="material-wahl" style={{ marginTop: 6 }}>
                {lesbar.map((m) => (
                  <label key={m.id} className="haken klein">
                    <input type="checkbox" checked={gewaehlt.includes(m.id)} onChange={(e) => setGewaehlt((g) => (e.target.checked ? [...g, m.id] : g.filter((x) => x !== m.id)))} />
                    {m.titel}
                  </label>
                ))}
              </div>
            </details>
          )}
          {fehler && <p className="meldung fehler klein">{mt(fehler)}</p>}
          <button
            type="button"
            className="knopf"
            style={{ justifySelf: "start" }}
            disabled={laeuft || auftrag.trim().length < 3}
            onClick={() =>
              starten(async () => {
                setFehler(null);
                const r = await kiSeiteAendernAktion(seiteId, auftrag, gewaehlt);
                if (r.ok && r.id) {
                  setStand(null);
                  setAuftragId(r.id);
                } else setFehler(r.text);
              })
            }
          >
            {tk.erstellen}
          </button>
          <p className="leise klein">{tk.hilfe}</p>
        </div>
      )}
    </section>
  );
}

/** Startzeit als „12:34“ eingeben */
function ZeitZeile({ start, setze }: { start: number; setze: (sek: number) => void }) {
  const tf = TEXTE[useSprache()].felder;
  const [text, setText] = useState(zeitText(start));
  const sek = zeitLesen(text);
  return (
    <label className="feld">
      <span className="hilfe">{tf.ab}</span>
      <input
        className="eingabe mono"
        value={text}
        inputMode="numeric"
        placeholder="12:34"
        onChange={(e) => {
          setText(e.target.value);
          const s = zeitLesen(e.target.value);
          if (s !== null) setze(s);
        }}
      />
      {sek === null && <span className="meldung fehler klein">{tf.zeitFehler}</span>}
    </label>
  );
}
