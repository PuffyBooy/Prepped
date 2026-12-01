"use client";
import Auswahl from "@/components/Auswahl";
import { STUFEN, stufeName } from "@/lib/stufen";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen } from "@/app/unterricht/stoff/MaterialHochladen";

/**
 * Gemeinsame Bausteine für „Stoff hochladen → die KI macht Themen daraus“: Admin (/admin/hochladen) und Lehrkraft
 * (/unterricht/stoff/hochladen). Die Server-Aktionen kommen als Props, damit jede Seite ihre eigenen (mit eigener Rechteprüfung) nutzt.
 */

export type Antwort = { ok: boolean; text: string };
export type StartDaten = { fach: string; stufe?: number | null; kursId?: number | null; pruefungId: number | null; wofuer: string; hinweis: string; materialIds: number[] };
export type StartAktion = (daten: StartDaten) => Promise<Antwort>;
export type EntscheidenAktion = (id: number, uebernehmen: boolean) => Promise<Antwort>;
export type ThemaAktion = (id: number, themaId: string, was: "freigeben" | "verwerfen" | "nochmal", opt?: { kursId?: number | null; hinweis?: string }) => Promise<Antwort>;
export type SchaetzungAktion = (dateien: { groesse: number; typ: string }[]) => Promise<{ vonMikro: number; bisMikro: number }>;

type Fach = { slug: string; name: string };
type Pruefung = { id: number; fach: string; text: string };
export type KursWahl = { id: number; name: string; fach: string };
type Datei = { name: string; prozent: number; groesse: number; typ: string; id?: number; fehler?: string };

/** 1234567 Millionstel → „1,23 $“ */
export function dollarText(mikro: number) {
  return `${(mikro / 1_000_000).toFixed(2).replace(".", ",")} $`;
}

/** Formular: Fach (oder „KI erkennt das Fach“), Stufe (Admin) bzw. Kurs (Lehrkraft), wofür, Dateien, Hinweis → „Mach daraus Stoff“ */
export function HochladenFormular({
  faecher,
  pruefungen,
  accept,
  maxMb,
  aus,
  startFach,
  kurse,
  starten: startAktion,
  schaetzen,
}: {
  faecher: Fach[];
  pruefungen: Pruefung[];
  accept: string;
  maxMb: number;
  aus: boolean;
  startFach?: string;
  /** nur Lehrkraft: ihre Kurse (dann ohne „Für welche Klasse?“) */
  kurse?: KursWahl[];
  starten: StartAktion;
  schaetzen: SchaetzungAktion;
}) {
  const router = useRouter();
  const eingabe = useRef<HTMLInputElement>(null);
  const lehrkraft = Boolean(kurse);
  const [fach, setFach] = useState(faecher.some((f) => f.slug === startFach) ? startFach! : "");
  const [stufe, setStufe] = useState("");
  const [kurs, setKurs] = useState("");
  const [pruefung, setPruefung] = useState("");
  const [wofuer, setWofuer] = useState("");
  const [hinweis, setHinweis] = useState("");
  const [erlaubt, setErlaubt] = useState(false);
  const [dateien, setDateien] = useState<Datei[]>([]);
  const [laedt, setLaedt] = useState(false);
  const [ergebnis, setErgebnis] = useState<Antwort | null>(null);
  const [schaetzung, setSchaetzung] = useState<{ vonMikro: number; bisMikro: number } | null>(null);
  const [startet, uebergang] = useTransition();
  const passende = fach ? pruefungen.filter((p) => p.fach === fach) : pruefungen;
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));

  const fertige = dateien.filter((d) => d.id);
  const ids = fertige.map((d) => d.id!);
  const nutzlast = JSON.stringify(fertige.map((d) => ({ groesse: d.groesse, typ: d.typ })));

  // Grobe Kostenschätzung, sobald sich die fertigen Dateien ändern
  useEffect(() => {
    const liste = JSON.parse(nutzlast) as { groesse: number; typ: string }[];
    if (!liste.length) return;
    let aktuell = true;
    schaetzen(liste)
      .then((s) => aktuell && setSchaetzung(s))
      .catch(() => aktuell && setSchaetzung(null));
    return () => {
      aktuell = false;
    };
  }, [nutzlast, schaetzen]);

  async function dazu(liste: FileList | null) {
    if (!liste?.length) return;
    setLaedt(true);
    let index = dateien.length - 1;
    for (const roh of [...liste]) {
      const datei = await verkleinern(roh);
      index++;
      const hier = index;
      setDateien((d) => [...d, { name: datei.name, prozent: 0, groesse: datei.size, typ: datei.type }]);
      const setzen = (x: Partial<Datei>) => setDateien((d) => d.map((y, j) => (j === hier ? { ...y, ...x } : y)));
      if (datei.size > maxMb * 1024 * 1024) {
        setzen({ fehler: `zu groß (höchstens ${maxMb} MB)` });
        continue;
      }
      const r = await hochladen(datei, `/api/material/hochladen?${new URLSearchParams({ name: datei.name, urheberrecht: "1" })}`, (prozent) => setzen({ prozent }));
      setzen({ prozent: 100, id: r.ok ? r.id : undefined, fehler: r.ok ? undefined : r.text });
    }
    setLaedt(false);
    if (eingabe.current) eingabe.current.value = "";
  }

  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        uebergang(async () => {
          const r = await startAktion({
            fach,
            ...(lehrkraft ? { kursId: kurs ? Number(kurs) : null } : { stufe: stufe ? Number(stufe) : null }),
            pruefungId: pruefung ? Number(pruefung) : null,
            wofuer,
            hinweis,
            materialIds: ids,
          });
          setErgebnis(r);
          if (r.ok) {
            setDateien([]);
            setHinweis("");
            setSchaetzung(null);
            router.refresh();
          }
        });
      }}
    >
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="h-fach">Fach</label>
          <Auswahl id="h-fach" className="eingabe" value={fach} onChange={(e) => (setFach(e.target.value), setPruefung(""), setKurs(""))}>
            <option value="">KI erkennt das Fach</option>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        {kurse ? (
          <div className="feld">
            <label htmlFor="h-kurs">
              Für welchen Kurs? <span className="leise">optional</span>
            </label>
            <Auswahl id="h-kurs" className="eingabe" value={kurs} onChange={(e) => setKurs(e.target.value)}>
              <option value="">kein Kurs (später zuweisen)</option>
              {kurse
                .filter((k) => !fach || k.fach === fach)
                .map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
            </Auswahl>
          </div>
        ) : (
          <div className="feld">
            <label htmlFor="h-stufe">Für welche Klasse?</label>
            <Auswahl id="h-stufe" className="eingabe" value={stufe} onChange={(e) => setStufe(e.target.value)}>
              <option value="">für alle Klassen</option>
              {STUFEN.map((s) => (
                <option key={s} value={s}>
                  {stufeName(s)}
                </option>
              ))}
            </Auswahl>
          </div>
        )}
        <div className="feld">
          <label htmlFor="h-pruefung">
            Wofür? <span className="leise">optional</span>
          </label>
          <Auswahl id="h-pruefung" className="eingabe" value={pruefung} onChange={(e) => setPruefung(e.target.value)}>
            <option value="">keine Prüfung</option>
            {passende.map((p) => (
              <option key={p.id} value={p.id}>
                für {p.text}
                {!fach && fachName.get(p.fach) && !p.text.includes(fachName.get(p.fach)!) ? ` (${fachName.get(p.fach)})` : ""}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="h-wofuer">
            oder als Text <span className="leise">optional</span>
          </label>
          <input id="h-wofuer" className="eingabe" value={wofuer} maxLength={120} placeholder="z. B. 2. Schularbeit, Jänner" onChange={(e) => setWofuer(e.target.value)} />
        </div>
      </div>

      <label className="haken klein">
        <input type="checkbox" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} />
        <span>Ich darf dieses Material verwenden (selbst erstellt, frei lizenziert oder kleine Teile für den Unterricht, § 42g UrhG).</span>
      </label>
      <div className="feld">
        <label htmlFor="h-dateien">Fotos, PDFs, Word, PowerPoint, Mitschriften</label>
        <input ref={eingabe} id="h-dateien" className="eingabe" type="file" multiple accept={accept} disabled={!erlaubt || laedt || aus} onChange={(e) => dazu(e.target.files)} />
      </div>
      {dateien.length > 0 && (
        <ul className="einfach-liste klein bau-dateien">
          {dateien.map((d, i) => (
            <li key={i}>
              {d.name}: {d.fehler ? <span className="fehler-text">{d.fehler}</span> : d.id ? "✓" : `${d.prozent} %`}
            </li>
          ))}
        </ul>
      )}
      <div className="feld">
        <label htmlFor="h-hinweis">
          Hinweis für die KI <span className="leise">optional</span>
        </label>
        <textarea id="h-hinweis" className="eingabe" rows={2} maxLength={1000} value={hinweis} placeholder="z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven“" onChange={(e) => setHinweis(e.target.value)} />
      </div>
      {ids.length > 0 && schaetzung && (
        <p className="bau-schaetzung leise klein">
          Grobe Schätzung der KI-Kosten: ca.{" "}
          {schaetzung.vonMikro === schaetzung.bisMikro ? dollarText(schaetzung.vonMikro) : `${dollarText(schaetzung.vonMikro).replace(" $", "")} bis ${dollarText(schaetzung.bisMikro)}`}. Die echten
          Kosten siehst du danach beim Stapel.
        </p>
      )}
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</p>}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={aus || laedt || startet || ids.length === 0}>
          {startet ? "Startet …" : "Mach daraus Stoff"}
        </button>
        {ids.length > 0 && (
          <span className="leise klein">
            {ids.length} {ids.length === 1 ? "Datei" : "Dateien"} bereit
          </span>
        )}
      </div>
    </form>
  );
}

/** Solange etwas läuft: alle paar Sekunden neu laden, damit der Stand stimmt */
export function NeuLaden() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

/** Knöpfe für ein Thema im Stapel: Freigeben (Lehrkraft mit Kurs), Verwerfen, Nochmal mit Hinweis */
export function ThemaKnoepfe({
  bauId,
  themaId,
  aktion,
  bereit,
  kurse,
  kursVorauswahl,
}: {
  bauId: number;
  themaId: string;
  aktion: ThemaAktion;
  /** alle Seiten des Themas gebaut (oder mit Fehler fertig) */
  bereit: boolean;
  /** nur Lehrkraft: Kurs-Auswahl beim Freigeben */
  kurse?: KursWahl[];
  kursVorauswahl?: number | null;
}) {
  const router = useRouter();
  const [e, setE] = useState<Antwort | null>(null);
  const [kurs, setKurs] = useState(kursVorauswahl ? String(kursVorauswahl) : "");
  const [nochmal, setNochmal] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [laeuft, uebergang] = useTransition();
  const los = (was: "freigeben" | "verwerfen" | "nochmal") =>
    uebergang(async () => {
      const r = await aktion(bauId, themaId, was, was === "freigeben" && kurse ? { kursId: kurs ? Number(kurs) : null } : was === "nochmal" ? { hinweis } : undefined);
      setE(r);
      if (r.ok && was === "nochmal") {
        setNochmal(false);
        setHinweis("");
      }
      router.refresh();
    });

  return (
    <div className="stapel bau-knoepfe">
      {kurse && (
        <div className="feld">
          <label className="klein" htmlFor={`kurs-${bauId}-${themaId}`}>
            Kurs beim Freigeben
          </label>
          <Auswahl id={`kurs-${bauId}-${themaId}`} name="kurs" className="eingabe" value={kurs} onChange={(x) => setKurs(x.target.value)}>
            <option value="">keinem Kurs zuweisen</option>
            {kurse.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      <div className="reihe">
        <button type="button" className="knopf klein" disabled={laeuft || !bereit} onClick={() => los("freigeben")}>
          Freigeben
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los("verwerfen")}>
          Verwerfen
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft || !bereit} aria-expanded={nochmal} onClick={() => setNochmal((x) => !x)}>
          Nochmal mit Hinweis
        </button>
      </div>
      {nochmal && (
        <div className="stapel bau-nochmal">
          <label className="klein" htmlFor={`nochmal-${bauId}-${themaId}`}>
            Was soll die KI anders machen? Die Seiten dieses Themas werden neu gebaut.
          </label>
          <textarea
            id={`nochmal-${bauId}-${themaId}`}
            name="nochmal"
            className="eingabe"
            rows={2}
            maxLength={1000}
            value={hinweis}
            placeholder="z. B. „mehr leichte Übungen, ohne Beweise“"
            onChange={(x) => setHinweis(x.target.value)}
          />
          <div className="reihe">
            <button type="button" className="knopf klein" disabled={laeuft || !hinweis.trim()} onClick={() => los("nochmal")}>
              Nochmal bauen
            </button>
          </div>
        </div>
      )}
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </div>
  );
}

/** Unten in der Stapel-Karte: „Alle freigeben“ und „Alle übrigen verwerfen“ */
export function BauEntscheiden({ id, fertig, aktion }: { id: number; fertig: boolean; aktion: EntscheidenAktion }) {
  const router = useRouter();
  const [e, setE] = useState<Antwort | null>(null);
  const [laeuft, uebergang] = useTransition();
  const los = (uebernehmen: boolean) =>
    uebergang(async () => {
      const r = await aktion(id, uebernehmen);
      setE(r);
      router.refresh();
    });
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe">
        {fertig && (
          <button type="button" className="knopf" disabled={laeuft} onClick={() => los(true)}>
            Alle freigeben
          </button>
        )}
        <button
          type="button"
          className="knopf geist"
          disabled={laeuft}
          onClick={() => window.confirm("Alle Themen, die noch nicht freigegeben sind, verwerfen? Was dafür gebaut wurde, wird gelöscht.") && los(false)}
        >
          Alle übrigen verwerfen
        </button>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </div>
  );
}
