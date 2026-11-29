"use client";
import Auswahl from "@/components/Auswahl";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { videoLinkLesen, webLinkLesen } from "@/lib/bloecke";
import { zeitText } from "@/lib/zeitmarken";
import {
  auszugNeuAktion,
  materialAendernAktion,
  materialLoeschenAktion,
  materialUebernehmenAktion,
  pdfSeiteAktion,
  transkriptLesenAktion,
  transkriptNeuAktion,
  transkriptSpeichernAktion,
} from "./aktionen";

export type MaterialEintrag = {
  id: number;
  titel: string;
  art: string;
  dateiname: string;
  typ: string;
  groesse: number;
  url: string;
  themaId: string | null;
  kiLesbar: boolean;
  besitzer?: string | null;
  /** nur bei Videos (hochgeladen oder YouTube/Vimeo-Link): Stand des Transkripts */
  video?: { status: "" | "wartet" | "laeuft" | "fertig" | "fehler"; fehler: string | null; quelle: string | null; dauerSek: number | null; hochgeladen: boolean } | null;
  mitschrift?: boolean;
  mitschriftDatum?: string | null;
  /** große PDFs: Aufbereitung für die KI */
  /** fertigBis: beim Aufbereiten sind die Seiten 1 bis hier schon fertig (erste Seiten zuerst) */
  pdf?: { status: "" | "wartet" | "laeuft" | "fertig" | "fehler"; fehler: string | null; seiten: number | null; fertigBis?: number | null } | null;
  /** Videos und Fotos: verkleinert? (lib/verkleinern.ts) */
  verkleinern?: { status: string; vorher: number | null; fehler: string | null } | null;
  /** Mediathek: auf wie vielen Lernseiten es vorkommt (fehlt = nicht gezählt) */
  verwendet?: number;
  erstelltAm?: string;
};

function symbol(m: MaterialEintrag) {
  if (m.art === "link") return videoLinkLesen(m.url) ? "▶" : "🔗";
  if (m.art === "video") return "🎬";
  if (m.typ.startsWith("image/")) return "🖼";
  if (m.typ === "application/pdf") return "📄";
  return "📎";
}

export function groesse(b: number) {
  if (!b) return "";
  return b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

/** Liste des Materials: ansehen, umbenennen, einem Thema zuordnen, löschen */
export default function MaterialListe({ liste, themen }: { liste: MaterialEintrag[]; themen?: { id: string; name: string }[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  // solange ein Transkript entsteht: regelmäßig nachsehen
  const wartend = liste.some(
    (m) => m.video?.status === "wartet" || m.video?.status === "laeuft" || m.pdf?.status === "wartet" || m.pdf?.status === "laeuft" || m.verkleinern?.status === "laeuft",
  );
  useEffect(() => {
    if (!wartend) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [wartend, router]);
  if (liste.length === 0) return <p className="leise">Noch kein Material.</p>;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      {meldung && <p className="meldung fehler klein">{meldung}</p>}
      <ul className="material-liste">
        {liste.map((m) => (
          <li key={m.id}>
            <span className="material-symbol" aria-hidden>
              {symbol(m)}
            </span>
            <div className="material-text">
              <a href={m.art === "link" ? (webLinkLesen(m.url)?.url ?? undefined) : `/api/material/${m.id}`} target="_blank" rel="noopener noreferrer nofollow">
                {m.titel}
              </a>
              <span className="leise klein">
                {m.art === "link" ? m.url : `${m.dateiname} · ${groesse(m.groesse)}`}
                {m.art !== "link" &&
                  (/\.goodnotes$/i.test(m.dateiname)
                    ? " · KI liest eingebettete PDFs und Bilder"
                    : m.kiLesbar
                      ? " · KI kann es lesen"
                      : m.art === "video"
                        ? ""
                        : " · KI kann es nicht lesen")}
                {m.besitzer ? ` · ${m.besitzer}` : ""}
                {m.verwendet !== undefined && (m.verwendet ? ` · auf ${m.verwendet} ${m.verwendet === 1 ? "Seite" : "Seiten"}` : " · auf keiner Seite")}
              </span>
              {m.verkleinern && <VerkleinernZeile v={m.verkleinern} groesse={m.groesse} />}
              {m.video && <TranskriptZeile m={m} video={m.video} />}
              {m.pdf && <PdfZeile m={m} pdf={m.pdf} />}
              {m.art === "datei" && <MitschriftZeile m={m} />}
              {m.typ === "application/pdf" && <PdfOnline m={m} />}
            </div>
            <div className="reihe" style={{ gap: 6 }}>
              {themen && (
                <Auswahl
                  className="eingabe klein-eingabe"
                  style={{ flex: "0 1 200px" }}
                  value={m.themaId ?? ""}
                  disabled={laeuft}
                  aria-label="Thema"
                  onChange={(e) =>
                    starten(async () => {
                      const r = await materialAendernAktion(m.id, { themaId: e.target.value || null });
                      setMeldung(r.ok ? null : r.text);
                    })
                  }
                >
                  <option value="">ohne Thema</option>
                  {themen.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Auswahl>
              )}
              {themen && <Uebernehmen m={m} themen={themen} />}
              <button
                type="button"
                className="symbol-knopf"
                title="Umbenennen"
                disabled={laeuft}
                onClick={() => {
                  const t = prompt("Neuer Titel:", m.titel);
                  if (t && t.trim() !== m.titel)
                    starten(async () => {
                      const r = await materialAendernAktion(m.id, { titel: t });
                      setMeldung(r.ok ? null : r.text);
                    });
                }}
              >
                ✎
              </button>
              <button
                type="button"
                className="symbol-knopf"
                title="Löschen"
                disabled={laeuft}
                onClick={() => {
                  if (confirm(`„${m.titel}“ löschen? Auf Seiten verschwindet es dann auch.`))
                    starten(async () => {
                      const r = await materialLoeschenAktion(m.id);
                      setMeldung(r.ok ? null : r.text);
                    });
                }}
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Videos und Fotos: Stand des Verkleinerns */
function VerkleinernZeile({ v, groesse: jetzt }: { v: NonNullable<MaterialEintrag["verkleinern"]>; groesse: number }) {
  const text =
    v.status === "fertig" && v.vorher
      ? `🗜 von ${groesse(v.vorher)} auf ${groesse(jetzt)} verkleinert`
      : v.status === "wartet"
        ? "🗜 wird bald verkleinert"
        : v.status === "laeuft"
          ? "⏳ wird gerade verkleinert …"
          : v.status === "fehler"
            ? `Verkleinern ging nicht: ${v.fehler ?? ""}`
            : "";
  if (!text) return null;
  return (
    <span className={`abzeichen ${v.status === "fertig" ? "gruen" : v.status === "fehler" ? "warn" : "grau"} verkleinern-status`} data-status={v.status} title={v.fehler ?? undefined} style={{ justifySelf: "start", marginTop: 4 }}>
      {text}
    </span>
  );
}

/** In ein weiteres Thema übernehmen: gleiche Datei, eigener Eintrag – kein zusätzlicher Platz */
function Uebernehmen({ m, themen }: { m: MaterialEintrag; themen: { id: string; name: string }[] }) {
  const [offen, setOffen] = useState(false);
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const andere = themen.filter((t) => t.id !== m.themaId);
  if (!andere.length) return null;
  return offen ? (
    <span className="reihe uebernehmen" style={{ gap: 6 }}>
      <Auswahl
        className="eingabe klein-eingabe"
        style={{ flex: "0 1 200px" }}
        defaultValue=""
        disabled={laeuft}
        aria-label="In dieses Thema übernehmen"
        onChange={(e) => {
          const ziel = e.target.value;
          if (!ziel) return;
          starten(async () => {
            const r = await materialUebernehmenAktion(m.id, ziel);
            setMeldung(r);
            if (r.ok) setOffen(false);
          });
        }}
      >
        <option value="">Thema wählen …</option>
        {andere.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </Auswahl>
      <button type="button" className="symbol-knopf" title="Abbrechen" onClick={() => setOffen(false)}>
        ✕
      </button>
    </span>
  ) : (
    <>
      <button type="button" className="symbol-knopf" title="In ein weiteres Thema übernehmen (braucht keinen zusätzlichen Platz)" aria-label="In weiteres Thema" disabled={laeuft} onClick={() => setOffen(true)}>
        ⧉
      </button>
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
    </>
  );
}

/** Transkript eines Videos: Stand, ansehen/korrigieren, neu erstellen (bei Links: von Hand einfügen) */
function TranskriptZeile({ m, video }: { m: MaterialEintrag; video: NonNullable<MaterialEintrag["video"]> }) {
  const router = useRouter();
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const oeffnen = () =>
    starten(async () => {
      const r = await transkriptLesenAktion(m.id);
      if (r.ok) {
        setText(r.transkript ?? "");
        setOffen(true);
        setMeldung(null);
      } else setMeldung({ ok: false, text: r.text });
    });
  const neu = () =>
    starten(async () => {
      const r = await transkriptNeuAktion(m.id);
      setMeldung(r);
      if (r.ok) {
        setOffen(false);
        router.refresh();
      }
    });
  const speichern = () =>
    starten(async () => {
      const r = await transkriptSpeichernAktion(m.id, text ?? "");
      setMeldung(r);
      if (r.ok) {
        setOffen(false);
        router.refresh();
      }
    });
  const s = video.status;
  return (
    <div className="transkript-zeile stapel" style={{ gap: 6 }}>
      <div className="reihe" style={{ gap: 8 }}>
        {s === "wartet" || s === "laeuft" ? (
          <span className="abzeichen grau transkript-status" data-status={s}>
            ⏳ Transkript wird erstellt …
          </span>
        ) : s === "fertig" ? (
          <span className="abzeichen gruen transkript-status" data-status={s}>
            📝 Transkript fertig{video.quelle === "hand" ? " (bearbeitet)" : ""}
            {video.dauerSek ? ` · ${zeitText(video.dauerSek)}` : ""}
          </span>
        ) : s === "fehler" ? (
          <span className="abzeichen warn transkript-status" data-status={s} title={video.fehler ?? undefined}>
            Fehler: {video.fehler}
          </span>
        ) : (
          <span className="leise klein transkript-status" data-status="">
            Noch kein Transkript
          </span>
        )}
        {s === "fertig" && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={offen ? () => setOffen(false) : oeffnen}>
            {offen ? "Schließen" : "Transkript ansehen"}
          </button>
        )}
        {s === "fehler" && video.hochgeladen && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={neu}>
            Nochmal versuchen
          </button>
        )}
        {(s === "" || s === "fehler") && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={offen ? () => setOffen(false) : oeffnen}>
            {offen ? "Schließen" : video.hochgeladen ? "Transkript einfügen" : "Transkript einfügen (z. B. von YouTube)"}
          </button>
        )}
        {s === "" && video.hochgeladen && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={neu}>
            Transkribieren
          </button>
        )}
      </div>
      {offen && (
        <div className="stapel transkript-editor" style={{ gap: 6 }}>
          <label className="leise klein" htmlFor={`tr-${m.id}`}>
            Eine Zeile je Abschnitt mit Zeitmarke, z. B. „[12:34] Jetzt rechnen wir das Integral …“. Ohne Zeitmarken wird alles ein Abschnitt ab 0:00.
          </label>
          <textarea id={`tr-${m.id}`} className="eingabe mono" rows={10} value={text ?? ""} onChange={(e) => setText(e.target.value)} />
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf klein" disabled={laeuft} onClick={speichern}>
              Speichern
            </button>
            {video.hochgeladen && s === "fertig" && (
              <button
                type="button"
                className="knopf geist klein"
                disabled={laeuft}
                onClick={() => {
                  if (confirm("Neu transkribieren? Deine Korrekturen gehen dabei verloren, und es kostet wieder.")) neu();
                }}
              >
                Neu transkribieren
              </button>
            )}
          </div>
        </div>
      )}
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
    </div>
  );
}

/** PDF unverändert online stellen: eigene Seite im Thema, die das PDF direkt zeigt */
function PdfOnline({ m }: { m: MaterialEintrag }) {
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string; id?: number } | null>(null);
  return (
    <div className="reihe pdf-online" style={{ gap: 8, marginTop: 6 }}>
      {ergebnis?.ok && ergebnis.id ? (
        <>
          <span className="meldung ok klein">{ergebnis.text}</span>
          <a className="knopf geist klein" href={`/unterricht/stoff/seite/${ergebnis.id}`}>
            Seite öffnen
          </a>
        </>
      ) : (
        <>
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft || !m.themaId}
            title={m.themaId ? "Neue Seite im Thema, die das PDF unverändert zeigt (zum Durchblättern und Herunterladen)" : "Erst einem Thema zuordnen"}
            onClick={() => starten(async () => setErgebnis(await pdfSeiteAktion(m.id)))}
          >
            🌐 Als PDF online stellen
          </button>
          {!m.themaId && <span className="leise klein">erst einem Thema zuordnen</span>}
          {ergebnis && !ergebnis.ok && <span className="meldung fehler klein">{ergebnis.text}</span>}
        </>
      )}
    </div>
  );
}

/** Datei als „Mitschrift aus dem Unterricht“ markieren (mit Datum) – hat beim KI-Seitenbau Vorrang */
function MitschriftZeile({ m }: { m: MaterialEintrag }) {
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  const [an, setAn] = useState(Boolean(m.mitschrift));
  const aendern = (d: { mitschrift?: boolean; mitschriftDatum?: string | null }) =>
    starten(async () => {
      const r = await materialAendernAktion(m.id, d);
      setFehler(r.ok ? null : r.text);
      if (!r.ok && d.mitschrift !== undefined) setAn(!d.mitschrift);
    });
  return (
    <div className="reihe mitschrift-zeile" style={{ gap: 8 }}>
      <label className="haken klein">
        <input
          type="checkbox"
          checked={an}
          disabled={laeuft}
          onChange={(e) => {
            setAn(e.target.checked);
            aendern({ mitschrift: e.target.checked });
          }}
        />
        <span>✍️ Mitschrift aus dem Unterricht</span>
      </label>
      {an && (
        <input
          type="date"
          className="eingabe klein-eingabe"
          style={{ width: "auto" }}
          aria-label="Datum der Mitschrift"
          defaultValue={m.mitschriftDatum ?? ""}
          disabled={laeuft}
          onChange={(e) => aendern({ mitschrift: true, mitschriftDatum: e.target.value || null })}
        />
      )}
      {fehler && <span className="meldung fehler klein">{fehler}</span>}
    </div>
  );
}

/** Großes PDF: Stand der Aufbereitung für die KI (abgeschrieben in Teilen) */
function PdfZeile({ m, pdf }: { m: MaterialEintrag; pdf: NonNullable<MaterialEintrag["pdf"]> }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const los = () =>
    starten(async () => {
      const r = await auszugNeuAktion(m.id);
      setMeldung(r);
      if (r.ok) router.refresh();
    });
  const s = pdf.status;
  const seiten = pdf.seiten ? ` (${pdf.seiten} Seiten)` : "";
  const bis = s === "laeuft" && pdf.fertigBis && pdf.seiten && pdf.fertigBis < pdf.seiten ? pdf.fertigBis : 0;
  return (
    <div className="reihe pdf-zeile" style={{ gap: 8, marginTop: 6 }}>
      {bis ? (
        <span className="abzeichen grau pdf-status" data-status={s} data-fertig-bis={bis} title="Die KI schreibt das PDF in Teilen ab – die ersten Seiten sind schon fertig.">
          ⏳ Seiten 1–{bis} fertig, weitere folgen … ({bis} von {pdf.seiten} Seiten)
        </span>
      ) : s === "wartet" || s === "laeuft" ? (
        <span className="abzeichen grau pdf-status" data-status={s}>
          ⏳ Wird für die KI aufbereitet …{seiten}
        </span>
      ) : s === "fertig" ? (
        <span className="abzeichen gruen pdf-status" data-status={s} title="Die KI hat das große PDF in Teilen abgeschrieben und liest beim Seitenbau den ganzen Inhalt.">
          📚 Für die KI aufbereitet{seiten}
        </span>
      ) : s === "fehler" ? (
        <span className="abzeichen warn pdf-status" data-status={s}>
          Fehler: {pdf.fehler}
          {pdf.fertigBis && pdf.seiten && pdf.fertigBis < pdf.seiten ? ` (Seiten 1–${pdf.fertigBis} sind schon fertig – „Nochmal versuchen“ macht dort weiter.)` : ""}
        </span>
      ) : (
        <span className="leise klein pdf-status" data-status="">
          Großes PDF{seiten} – für den Seitenbau zu groß
        </span>
      )}
      {(s === "" || s === "fehler") && (
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={los}>
          {s === "fehler" ? "Nochmal versuchen" : "Für die KI aufbereiten"}
        </button>
      )}
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
    </div>
  );
}
