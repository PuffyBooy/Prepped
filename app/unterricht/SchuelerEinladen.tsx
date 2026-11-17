"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { klassenEinladungErstellen, klassenEinladungZurueckziehen, type KlassenEinladungErgebnis } from "./aktionen";
import KopierKnopf from "@/app/admin/einladungen/KopierKnopf";

export type AktiverLink = { id: number; klasse: string; link: string; code: string; qr: string; genutzt: number; max: number; bis: string };

/** Großansicht zum Herzeigen am Beamer: QR-Code, Code und Link */
function Grossansicht({ klasse, link, code, qr, zu }: { klasse: string; link: string; code: string; qr: string; zu: () => void }) {
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && zu();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [zu]);
  return (
    <div className="einladen-gross" role="dialog" aria-label={`Einladung ${klasse}`} onClick={zu}>
      <div className="einladen-gross-innen" onClick={(e) => e.stopPropagation()}>
        <span className="tag">Klasse {klasse} · Prepped</span>
        <div className="einladen-qr gross" dangerouslySetInnerHTML={{ __html: qr }} />
        <p>Mit dem Handy scannen – oder auf prepped registrieren mit dem Code</p>
        <b className="mono einladen-code">{code}</b>
        <span className="mono leise klein">{link}</span>
        <button type="button" className="knopf geist" onClick={zu}>
          Schließen
        </button>
      </div>
    </div>
  );
}

/**
 * „Schüler einladen“ auf der Klassen- und Kursseite: Link mit Code und QR-Code erstellen,
 * aktive Links kopieren, groß zeigen oder zurückziehen.
 */
export default function SchuelerEinladen({ klassen, aktiv }: { klassen: { id: number; name: string }[]; aktiv: AktiverLink[] }) {
  const router = useRouter();
  const [klasseId, setKlasseId] = useState(klassen[0]?.id ?? 0);
  const [tage, setTage] = useState(30);
  const [max, setMax] = useState(0);
  const [neu, setNeu] = useState<(KlassenEinladungErgebnis & { klasse: string }) | null>(null);
  const [gross, setGross] = useState<{ klasse: string; link: string; code: string; qr: string } | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const name = (id: number) => klassen.find((k) => k.id === id)?.name ?? "";

  if (!klassen.length) return <p className="leise klein">Dieser Kurs hat noch keine Klasse – zuerst unter Einstellungen eine Klasse wählen.</p>;
  return (
    <div className="stapel" style={{ gap: 12 }}>
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        {klassen.length > 1 && (
          <label className="feld">
            <span className="klein">Klasse</span>
            <Auswahl className="eingabe" value={klasseId} onChange={(e) => setKlasseId(Number(e.target.value))}>
              {klassen.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </Auswahl>
          </label>
        )}
        <label className="feld">
          <span className="klein">Gültig</span>
          <Auswahl className="eingabe" value={tage} onChange={(e) => setTage(Number(e.target.value))}>
            <option value={7}>7 Tage</option>
            <option value={14}>14 Tage</option>
            <option value={30}>30 Tage</option>
            <option value={90}>90 Tage</option>
          </Auswahl>
        </label>
        <label className="feld">
          <span className="klein">Für</span>
          <Auswahl className="eingabe" value={max} onChange={(e) => setMax(Number(e.target.value))}>
            <option value={0}>die ganze Klasse</option>
            <option value={40}>bis 40 Personen</option>
            <option value={30}>bis 30 Personen</option>
            <option value={1}>1 Person</option>
          </Auswahl>
        </label>
        <button
          type="button"
          className="knopf"
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              const r = await klassenEinladungErstellen(klasseId, tage, max);
              setNeu({ ...r, klasse: name(klasseId) });
              router.refresh();
            })
          }
        >
          {laeuft ? "Erstellt …" : "🔗 Einladungslink erstellen"}
        </button>
      </div>

      {neu && !neu.ok && <p className="meldung fehler klein">{neu.text}</p>}
      {neu?.ok && neu.link && neu.code && neu.qr && (
        <div className="einladen-neu">
          <div className="einladen-qr" dangerouslySetInnerHTML={{ __html: neu.qr }} />
          <div className="stapel" style={{ gap: 8, minWidth: 0 }}>
            <span className="meldung ok klein">{neu.text}</span>
            <span className="klein leise">Code</span>
            <b className="mono einladen-code">{neu.code}</b>
            <code className="link-kasten">{neu.link}</code>
            <div className="reihe" style={{ gap: 8 }}>
              <KopierKnopf text={neu.link} />
              <KopierKnopf text={neu.code} beschriftung="Code kopieren" />
              <button type="button" className="knopf klein" onClick={() => setGross({ klasse: neu.klasse, link: neu.link!, code: neu.code!, qr: neu.qr! })}>
                ⛶ Groß zeigen
              </button>
            </div>
          </div>
        </div>
      )}

      {aktiv.length > 0 && (
        <div className="stapel" style={{ gap: 6 }}>
          <b className="klein">Aktive Links ({aktiv.length})</b>
          <ul className="einladen-liste">
            {aktiv.map((a) => (
              <li key={a.id}>
                <span>
                  <b className="mono">{a.code}</b>
                  {klassen.length > 1 && <span className="leise klein"> · {a.klasse}</span>}
                  <small>
                    {a.genutzt} {a.max ? `von ${a.max}` : ""} beigetreten · bis {a.bis}
                  </small>
                </span>
                <span className="reihe" style={{ gap: 6 }}>
                  <KopierKnopf text={a.link} />
                  <button type="button" className="knopf geist klein" onClick={() => setGross(a)}>
                    ⛶ Groß
                  </button>
                  <button
                    type="button"
                    className="knopf warn klein"
                    disabled={laeuft}
                    onClick={() => {
                      if (!confirm(`Link ${a.code} zurückziehen? Er geht dann nicht mehr (wer schon drin ist, bleibt drin).`)) return;
                      starten(async () => {
                        const r = await klassenEinladungZurueckziehen(a.id);
                        setMeldung(r.text);
                        router.refresh();
                      });
                    }}
                  >
                    Zurückziehen
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {meldung && <p className="meldung ok klein">{meldung}</p>}
      {gross && <Grossansicht {...gross} zu={() => setGross(null)} />}
    </div>
  );
}
