"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { abhakenBestaetigen } from "@/app/chats/aktionen";
import { setStatus, setVorschau } from "@/app/uebungen/aktionen";
import Md from "@/components/bloecke/Md";
import TutorZeichnung from "@/components/TutorZeichnung";
import { abhakMoment, feiernWennFertig } from "@/components/wow/feier";
import Kaestchen from "@/components/wow/Kaestchen";
import WartenShow from "@/components/wow/WartenShow";
import type { AbgabeKarte, AbhakenKarte, FehlerKarte, Karte, SetKarte, Teil } from "@/lib/tutor-teile";

/**
 * Was der Tutor mit Werkzeugen nachgeschaut hat (lib/tutor-werkzeuge.ts), als Zeilen und Karten im Chat:
 * „✓ Hat deine Abgaben nachgeschaut“, Abgabe-Karte, „Deine typischen Fehler“ und „2.18 abhaken?“ mit Ja/Nein,
 * dazu Sets, die der Tutor bauen lässt (Fortschritt, dann Vorschau und „Öffnen“), und Zeichnungen.
 */

const WIEN = "Europe/Vienna";
const tagSchluessel = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: WIEN });

/** „heute 8:00“, „morgen 8:00“, „Fr. 8:00“, „4.12.“ oder „Frist vorbei“ – und ob es eilt */
function fristAnzeige(iso: string | null): { text: string; eilig: boolean } | null {
  if (!iso) return null;
  const d = new Date(iso);
  const jetzt = new Date();
  if (d < jetzt) return { text: "Frist vorbei", eilig: true };
  const zeit = d.toLocaleTimeString("de-AT", { timeZone: WIEN, hour: "numeric", minute: "2-digit" });
  const tage = Math.round((Date.parse(tagSchluessel(d)) - Date.parse(tagSchluessel(jetzt))) / 86_400_000);
  if (tage === 0) return { text: `heute ${zeit}`, eilig: true };
  if (tage === 1) return { text: `morgen ${zeit}`, eilig: true };
  if (tage < 7) return { text: `${d.toLocaleDateString("de-AT", { timeZone: WIEN, weekday: "short" })} ${zeit}`, eilig: tage <= 2 };
  return { text: d.toLocaleDateString("de-AT", { timeZone: WIEN, day: "numeric", month: "numeric" }), eilig: false };
}

function Balken({ erledigt, gesamt, schwelle }: { erledigt: number; gesamt: number; schwelle: number }) {
  const anteil = gesamt ? Math.min(100, (erledigt / gesamt) * 100) : 0;
  return (
    <div className="tk-balken" role="progressbar" aria-valuemin={0} aria-valuemax={gesamt} aria-valuenow={erledigt} aria-label={`${erledigt} von ${gesamt} erledigt`}>
      <i style={{ width: `${anteil}%` }} />
      <s style={{ left: `${Math.min(100, schwelle)}%` }} title={`${schwelle} %`} />
    </div>
  );
}

const beispieleText = (n: number) => `${n} ${n === 1 ? "Beispiel" : "Beispiele"}`;

function AbgabeAnsicht({ k }: { k: AbgabeKarte }) {
  const frist = fristAnzeige(k.frist);
  return (
    <div className="tutor-karte">
      <div className="tk-kopf">
        <div>
          <b>{k.titel}</b>
          {k.ort && <small>{k.ort}</small>}
        </div>
        {frist && <span className={`tk-frist${frist.eilig ? " eilig" : ""}`}>{frist.text}</span>}
      </div>
      <Balken erledigt={k.erledigt} gesamt={k.gesamt} schwelle={k.schwelle} />
      <div className="tk-zahlen">
        <span>
          <b>{k.erledigt}</b> von {k.gesamt} erledigt
        </span>
        <span>
          nötig: <b>{k.noetig}</b> ({k.schwelle} %)
        </span>
      </div>
      <ul className="tk-raster" aria-label="Beispiele">
        {k.beispiele.map((b) => (
          <li key={b.id} className={`${b.erledigt ? "an" : ""}${b.bonus ? " bonus" : ""}`} title={b.bonus ? `Bonus: ${b.bonus}` : b.erledigt ? "erledigt" : "offen"}>
            {b.bonus && <span aria-hidden="true">★ </span>}
            {b.text}
            <span className="sr-only">{b.erledigt ? " (erledigt)" : " (offen)"}{b.bonus ? `, Bonus ${b.bonus}` : ""}</span>
          </li>
        ))}
      </ul>
      {!k.abhakenErlaubt && <small className="leise">Die Frist ist vorbei – abhaken geht nicht mehr.</small>}
      <Link href={`/abgaben/${k.blattId}`} className="klein tk-link">
        Zum Blatt →
      </Link>
    </div>
  );
}

function FehlerAnsicht({ k }: { k: FehlerKarte }) {
  return (
    <div className="tutor-karte">
      <div className="tk-kopf">
        <div>
          <b>Deine typischen Fehler</b>
          <small>
            {k.fach ?? "Alle Fächer"} · {k.offen} {k.offen === 1 ? "offener Eintrag" : "offene Einträge"}
          </small>
        </div>
      </div>
      <ul className="tk-fehler">
        {k.fehler.map((f, i) => (
          <li key={i}>
            <b>{f.name}</b>
            {f.beispiel && <span>{f.beispiel}</span>}
            <em>{f.anzahl}×</em>
          </li>
        ))}
      </ul>
      <Link href="/uebungen/fehlerheft" className="klein tk-link">
        Zum Fehlerheft →
      </Link>
    </div>
  );
}

function AbhakenAnsicht({ k, chatId, aktiv, geaendert }: { k: AbhakenKarte; chatId: number | null; aktiv: boolean; geaendert?: (k: AbhakenKarte) => void }) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const karte = useRef<HTMLDivElement>(null);
  async function antworten(ja: boolean) {
    if (!chatId) return;
    setLaeuft(true);
    setFehler(null);
    const e = await abhakenBestaetigen(chatId, k.id, ja).catch(() => ({ ok: false, karte: undefined, text: "Keine Verbindung zum Server." }));
    setLaeuft(false);
    if (e.karte) {
      geaendert?.(e.karte);
      // Idee 2: abgehakt → kleiner Moment an der Karte; Feier, wenn damit alle Beispiele des Blatts erledigt sind
      const st = e.karte.stand;
      if (ja && e.karte.status === "erledigt") {
        abhakMoment(karte.current);
        if (st) feiernWennFertig(karte.current, st.erledigt, st.gesamt);
      }
    } else setFehler(e.text ?? "Hat nicht geklappt.");
  }
  const s = k.stand;
  const fehlen = s ? Math.max(0, s.noetig - s.erledigt) : 0;
  return (
    <div ref={karte} className={`tutor-karte${k.status === "erledigt" ? " fertig" : ""}`} role="group" aria-label={`${k.beispiel} abhaken`}>
      <div className="tk-kopf">
        <div>
          <b>{k.status === "erledigt" ? `✓ ${k.beispiel} ist abgehakt` : `${k.beispiel} als erledigt abhaken?`}</b>
          <small>
            {k.titel}
            {k.status === "offen" ? " · Deine Lehrkraft sieht das in ihrer Tabelle." : ""}
            {k.status === "offen" && k.verspaetet ? " Die Frist ist vorbei, es wird als verspätet markiert." : ""}
          </small>
        </div>
      </div>
      {k.status === "offen" &&
        (aktiv ? (
          <div className="tk-knoepfe">
            <button type="button" className="knopf" onClick={() => antworten(true)} disabled={laeuft || !chatId}>
              ✓ Ja, abhaken
            </button>
            <button type="button" className="knopf geist" onClick={() => antworten(false)} disabled={laeuft || !chatId}>
              Nein
            </button>
          </div>
        ) : (
          <small className="leise">Noch nicht bestätigt.</small>
        ))}
      {k.status === "erledigt" && s && (
        <>
          <Balken erledigt={s.erledigt} gesamt={s.gesamt} schwelle={s.schwelle ?? (s.gesamt ? Math.round((s.noetig / s.gesamt) * 100) : 80)} />
          <span className="klein">
            Erledigt: <b>{s.erledigt} von {s.gesamt}</b>.{" "}
            {fehlen > 0 ? (
              <>
                Noch <b>{beispieleText(fehlen)}</b> bis {s.schwelle ? `zu den ${s.schwelle} %` : "es reicht"}.
              </>
            ) : (
              <>Du hast genug – stark! 💪</>
            )}
            {k.verspaetet ? " (als verspätet markiert)" : ""}
          </span>
        </>
      )}
      {k.status === "nein" && <small className="leise">Nicht abgehakt.</small>}
      {k.status === "fehler" && <small className="tk-warn">{k.hinweis ?? "Hat nicht geklappt."}</small>}
      {fehler && (
        <small className="tk-warn" role="alert">
          {fehler}
        </small>
      )}
    </div>
  );
}

type Vorschau = NonNullable<Awaited<ReturnType<typeof setVorschau>>>;
const BAUT_TEXT: Record<SetKarte["sorte"], string> = {
  uebungen: "Baut dein Übungsset …",
  gezielt: "Baut ein Übungsset aus deinen Fehlern …",
  probe: "Baut deine Probe-Schularbeit …",
  lernkarten: "Schreibt deine Lernkarten …",
  zusammenfassung: "Schreibt deine Zusammenfassung …",
};
/** Idee 9: was beim Bauen wirklich passiert – als Tätigkeiten, ohne erfundene Zwischenergebnisse */
const BAU_SCHRITTE: Record<SetKarte["sorte"], string[]> = {
  uebungen: ["Lese deinen Stoff", "Wähle passende Aufgaben", "Schreibe Lösungen und Tipps dazu", "Mische von leicht nach schwer"],
  gezielt: ["Schau in dein Fehlerheft", "Wähle Aufgaben zu deinen Fehlern", "Schreibe Lösungen und Tipps dazu"],
  probe: ["Schau in dein Fehlerheft", "Stelle die Aufgaben zusammen", "Schreibe Lösungen und Tipps dazu"],
  lernkarten: ["Lese deinen Stoff", "Such die wichtigsten Begriffe", "Schreibe deine Lernkarten"],
  zusammenfassung: ["Lese deinen Stoff", "Such das Wichtigste heraus", "Schreibe deine Zusammenfassung"],
};

/**
 * Set, das der Tutor bauen lässt: solange die KI baut, Fortschrittsbalken (geschätzt) und alle 3 Sekunden setStatus;
 * danach Vorschau (2 Lernkarten bzw. 3 Stichpunkte) und „Öffnen“. Beim Nachlesen eines Gesprächs: gleich der aktuelle Stand.
 */
function SetAnsicht({ k, wow }: { k: SetKarte; wow: boolean }) {
  const [status, setStatusText] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [vorschau, setVorschauDaten] = useState<Vorschau | null>(null);
  const [sekunden, setSekunden] = useState(0);
  const baut = status === null || status === "wartet" || status === "laeuft";
  useEffect(() => {
    let aus = false;
    let runden = 0;
    let zeit: ReturnType<typeof setTimeout> | undefined;
    const fragen = async () => {
      const s = await setStatus(k.setId).catch(() => null);
      if (aus) return;
      if (!s) {
        setStatusText("weg");
        return;
      }
      if (s.status === "wartet" || s.status === "laeuft") {
        setStatusText(s.status);
        // höchstens 10 Minuten nachfragen
        if (++runden < 200) zeit = setTimeout(fragen, 3000);
        return;
      }
      const v = await setVorschau(k.setId).catch(() => null);
      if (aus) return;
      setVorschauDaten(v);
      setFehler(s.fehler);
      setStatusText(s.status);
    };
    zeit = setTimeout(fragen, 300);
    return () => {
      aus = true;
      clearTimeout(zeit);
    };
  }, [k.setId]);
  useEffect(() => {
    if (!baut) return;
    const t = setInterval(() => setSekunden((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [baut]);
  const href = `/uebungen/${k.setId}`;
  if (status === "weg")
    return (
      <div className="tutor-karte">
        <b className="tk-titel">{k.titel}</b>
        <small className="leise">Dieses Set gibt es nicht mehr.</small>
      </div>
    );
  if (baut) {
    // geschätzter Fortschritt: schnell bis ~60 %, dann langsamer, nie ganz voll
    const anteil = Math.min(92, Math.round(100 * (1 - Math.exp(-sekunden / 25))));
    return (
      <div className="tutor-karte" role={wow ? undefined : "status"} aria-live={wow ? undefined : "polite"}>
        {wow ? (
          <WartenShow titel={BAUT_TEXT[k.sorte]} schritte={BAU_SCHRITTE[k.sorte]} kompakt />
        ) : (
          <div className="tutor-tat tk-baut">
            <i aria-hidden="true">⚙</i>
            {BAUT_TEXT[k.sorte]}
          </div>
        )}
        <div className="tk-kopf">
          <div>
            <b>{k.titel}</b>
            <small>{k.info}</small>
          </div>
        </div>
        {!wow && (
          <div className="tk-balken tk-bau" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={anteil} aria-label="Wird gebaut">
            <i style={{ width: `${anteil}%` }} />
          </div>
        )}
        <small className="leise">Fertig in etwa einer Minute. Du kannst weiterschreiben.</small>
      </div>
    );
  }
  if (status === "fehler" && !vorschau?.karten && !vorschau?.punkte.length)
    return (
      <div className="tutor-karte">
        <b className="tk-titel">{k.titel}</b>
        <small className="tk-warn">{fehler || "Das hat nicht geklappt."}</small>
        <Link href={href} className="knopf geist klein tk-link">
          Nochmal versuchen →
        </Link>
      </div>
    );
  const titel = k.sorte === "uebungen" && vorschau?.titel ? vorschau.titel : k.titel;
  return (
    <div className="tutor-karte fertig">
      <div className="tk-kopf">
        <div>
          <b>{titel}</b>
          <small>
            {k.sorte === "lernkarten" && vorschau?.karten ? `${vorschau.karten} Karten · aus dem Stoff deiner Klasse` : k.info}
          </small>
        </div>
        <span className="tk-neu">neu</span>
      </div>
      {k.sorte === "lernkarten" && vorschau && vorschau.vorne.length > 0 && (
        <ul className="tk-lernkarten">
          {vorschau.vorne.map((c, i) => (
            <li key={i}>
              <b>{c.vorne}</b>
              <span>{c.hinten}</span>
            </li>
          ))}
        </ul>
      )}
      {k.sorte === "zusammenfassung" && vorschau && vorschau.punkte.length > 0 && (
        <div className="tk-punkte">
          <Md text={vorschau.punkte.map((p) => `- ${p}`).join("\n")} />
        </div>
      )}
      <div className="tk-knoepfe">
        <Link href={href} className="knopf klein">
          {k.sorte === "lernkarten" ? "Lernen starten" : k.sorte === "zusammenfassung" ? "Ganz ansehen" : "Öffnen"}
        </Link>
        <Link href="/uebungen" className="knopf geist klein">
          Zu „Üben“
        </Link>
      </div>
    </div>
  );
}

export function KarteAnsicht({ karte, chatId, aktiv, geaendert, wow = false }: { karte: Karte; chatId: number | null; aktiv: boolean; geaendert?: (k: AbhakenKarte) => void; wow?: boolean }) {
  if (karte.art === "abgabe") return <AbgabeAnsicht k={karte} />;
  if (karte.art === "fehler") return <FehlerAnsicht k={karte} />;
  if (karte.art === "set") return <SetAnsicht k={karte} wow={wow} />;
  if (karte.art === "zeichnung") return <TutorZeichnung z={karte.zeichnung} />;
  return <AbhakenAnsicht k={karte} chatId={chatId} aktiv={aktiv} geaendert={geaendert} />;
}

/** „Schaut deine Abgaben nach …“ bzw. „✓ Hat deine Abgaben nachgeschaut“ */
export function WerkzeugZeile({ teil, wow = false }: { teil: Extract<Teil, { typ: "werkzeug" }>; wow?: boolean }) {
  return (
    <div className={`tutor-tat${teil.fertig ? " fertig" : ""}`}>
      {/* Idee 3/9: solange das Werkzeug läuft, denkt das Kästchen statt „…“ */}
      {wow && !teil.fertig ? <Kaestchen zustand="denkt" groesse={24} /> : <i aria-hidden="true">{teil.fertig ? "✓" : "…"}</i>}
      {teil.text}
    </div>
  );
}
