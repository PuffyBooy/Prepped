"use client";
import Link from "next/link";
import { useState } from "react";
import { abhakenBestaetigen } from "@/app/chats/aktionen";
import type { AbgabeKarte, AbhakenKarte, FehlerKarte, Karte, Teil } from "@/lib/tutor-teile";

/**
 * Was der Tutor mit Werkzeugen nachgeschaut hat (lib/tutor-werkzeuge.ts), als Zeilen und Karten im Chat:
 * „✓ Hat deine Abgaben nachgeschaut“, Abgabe-Karte, „Deine typischen Fehler“ und „2.18 abhaken?“ mit Ja/Nein.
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
  async function antworten(ja: boolean) {
    if (!chatId) return;
    setLaeuft(true);
    setFehler(null);
    const e = await abhakenBestaetigen(chatId, k.id, ja).catch(() => ({ ok: false, karte: undefined, text: "Keine Verbindung zum Server." }));
    setLaeuft(false);
    if (e.karte) geaendert?.(e.karte);
    else setFehler(e.text ?? "Hat nicht geklappt.");
  }
  const s = k.stand;
  const fehlen = s ? Math.max(0, s.noetig - s.erledigt) : 0;
  return (
    <div className={`tutor-karte${k.status === "erledigt" ? " fertig" : ""}`} role="group" aria-label={`${k.beispiel} abhaken`}>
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

export function KarteAnsicht({ karte, chatId, aktiv, geaendert }: { karte: Karte; chatId: number | null; aktiv: boolean; geaendert?: (k: AbhakenKarte) => void }) {
  if (karte.art === "abgabe") return <AbgabeAnsicht k={karte} />;
  if (karte.art === "fehler") return <FehlerAnsicht k={karte} />;
  return <AbhakenAnsicht k={karte} chatId={chatId} aktiv={aktiv} geaendert={geaendert} />;
}

/** „Schaut deine Abgaben nach …“ bzw. „✓ Hat deine Abgaben nachgeschaut“ */
export function WerkzeugZeile({ teil }: { teil: Extract<Teil, { typ: "werkzeug" }> }) {
  return (
    <div className={`tutor-tat${teil.fertig ? " fertig" : ""}`}>
      <i aria-hidden="true">{teil.fertig ? "✓" : "…"}</i>
      {teil.text}
    </div>
  );
}
