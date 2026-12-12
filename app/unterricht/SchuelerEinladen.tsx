"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { klassenEinladungErstellen, klassenEinladungZurueckziehen, type KlassenEinladungErgebnis } from "./aktionen";
import KopierKnopf from "@/app/admin/einladungen/KopierKnopf";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./sprachtexte";

export type AktiverLink = { id: number; klasse: string; link: string; code: string; qr: string; genutzt: number; max: number; bis: string };

/** Großansicht zum Herzeigen am Beamer: QR-Code, Code und Link */
function Grossansicht({ klasse, link, code, qr, zu }: { klasse: string; link: string; code: string; qr: string; zu: () => void }) {
  const t = TEXTE[useSprache()].einladen;
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && zu();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [zu]);
  return (
    <div className="einladen-gross" role="dialog" aria-label={t.einladung(klasse)} onClick={zu}>
      <div className="einladen-gross-innen" onClick={(e) => e.stopPropagation()}>
        <span className="tag">{t.tag(klasse)}</span>
        <div className="einladen-qr gross" dangerouslySetInnerHTML={{ __html: qr }} />
        <p>{t.scannen}</p>
        <b className="mono einladen-code">{code}</b>
        <span className="mono leise klein">{link}</span>
        <button type="button" className="knopf geist" onClick={zu}>
          {t.schliessen}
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
  const t = TEXTE[useSprache()].einladen;
  const m = useMeldung();

  if (!klassen.length) return <p className="leise klein">{t.keineKlasse}</p>;
  return (
    <div className="stapel" style={{ gap: 12 }}>
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        {klassen.length > 1 && (
          <label className="feld">
            <span className="klein">{t.klasse}</span>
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
          <span className="klein">{t.gueltig}</span>
          <Auswahl className="eingabe" value={tage} onChange={(e) => setTage(Number(e.target.value))}>
            <option value={7}>{t.tage(7)}</option>
            <option value={14}>{t.tage(14)}</option>
            <option value={30}>{t.tage(30)}</option>
            <option value={90}>{t.tage(90)}</option>
          </Auswahl>
        </label>
        <label className="feld">
          <span className="klein">{t.fuer}</span>
          <Auswahl className="eingabe" value={max} onChange={(e) => setMax(Number(e.target.value))}>
            <option value={0}>{t.ganzeKlasse}</option>
            <option value={40}>{t.bisPersonen(40)}</option>
            <option value={30}>{t.bisPersonen(30)}</option>
            <option value={1}>{t.einePerson}</option>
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
          {laeuft ? t.erstellt : t.erstellen}
        </button>
      </div>

      {neu && !neu.ok && <p className="meldung fehler klein">{m(neu.text)}</p>}
      {neu?.ok && neu.link && neu.code && neu.qr && (
        <div className="einladen-neu">
          <div className="einladen-qr" dangerouslySetInnerHTML={{ __html: neu.qr }} />
          <div className="stapel" style={{ gap: 8, minWidth: 0 }}>
            <span className="meldung ok klein">{m(neu.text)}</span>
            <span className="klein leise">{t.code}</span>
            <b className="mono einladen-code">{neu.code}</b>
            <code className="link-kasten">{neu.link}</code>
            <div className="reihe" style={{ gap: 8 }}>
              <KopierKnopf text={neu.link} beschriftung={t.linkKopieren} />
              <KopierKnopf text={neu.code} beschriftung={t.codeKopieren} />
              <button type="button" className="knopf klein" onClick={() => setGross({ klasse: neu.klasse, link: neu.link!, code: neu.code!, qr: neu.qr! })}>
                {t.grossZeigen}
              </button>
            </div>
          </div>
        </div>
      )}

      {aktiv.length > 0 && (
        <div className="stapel" style={{ gap: 6 }}>
          <b className="klein">{t.aktiv(aktiv.length)}</b>
          <ul className="einladen-liste">
            {aktiv.map((a) => (
              <li key={a.id}>
                <span>
                  <b className="mono">{a.code}</b>
                  {klassen.length > 1 && <span className="leise klein"> · {a.klasse}</span>}
                  <small>{t.beigetreten(a.genutzt, a.max, a.bis)}</small>
                </span>
                <span className="reihe" style={{ gap: 6 }}>
                  <KopierKnopf text={a.link} beschriftung={t.linkKopieren} />
                  <button type="button" className="knopf geist klein" onClick={() => setGross(a)}>
                    {t.gross}
                  </button>
                  <button
                    type="button"
                    className="knopf warn klein"
                    disabled={laeuft}
                    onClick={() => {
                      if (!confirm(t.zurueckFrage(a.code))) return;
                      starten(async () => {
                        const r = await klassenEinladungZurueckziehen(a.id);
                        setMeldung(r.text);
                        router.refresh();
                      });
                    }}
                  >
                    {t.zurueckziehen}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {meldung && <p className="meldung ok klein">{m(meldung)}</p>}
      {gross && <Grossansicht {...gross} zu={() => setGross(null)} />}
    </div>
  );
}
