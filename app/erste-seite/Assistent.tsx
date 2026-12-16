"use client";
/**
 * Mitmach-Tutorial „Deine erste Seite“ (lib/erste-seite.ts): Schritt für Schritt mit der Person ihre erste Lernseite
 * bauen. Schüler:in: Fach → Stoff (fehlt die KI-Einwilligung, zuerst der kurze KI-Hinweis, dann Datei/Foto oder Text,
 * Pflicht) → Wofür (freiwillig, mit Prüfung) → Bauen → Fertig. Der Hinweis kommt VOR dem Dateiwähler, weil schon das
 * Hochladen die Einwilligung braucht (app/api/material/hochladen → lib/selbst-bauen.ts). Lehrkraft: Fach + Kurs → Material → Bauen → Fertig mit Freigeben für den Kurs.
 *
 * Während die KI baut (ein paar Minuten), zeigt das Tutorial die wichtigsten Stellen der App: der jeweilige Punkt in
 * der Leiste oben (bzw. unten am Handy) leuchtet. Den Stand des Stapels bringt die Seite vom Server mit; solange gebaut
 * wird, lädt sie alle 4 Sekunden neu (wie components/StoffBauKarten). „Später“ führt zurück auf Heute (Karte
 * „Weitermachen“) – der Stapel baut am Server weiter.
 *
 * Bis gebaut wird, merkt sich der Server den Stand (Schritt, Fach, Wofür, hochgeladene Dateien – lib/erste-seite.ts
 * Entwurf): nach dem Neuladen oder einem Umweg geht es im selben Schritt weiter.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { hochladen } from "@/app/unterricht/stoff/MaterialHochladen";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import KiZustimmen, { KiZustimmenLink } from "@/components/KiZustimmen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { verkleinern } from "@/lib/browser/bild";
import type { ErsteSeiteEntwurf } from "@/lib/erste-seite";
import { ersteSeiteEntwurfMerken, ersteSeiteFertig, ersteSeiteFreigeben, ersteSeiteSpaeter, ersteSeiteStarten } from "./aktionen";
import { TEXTE } from "./texte";
import "@/components/erste-seite.css";

export type Fach = { slug: string; name: string };
/** Auswahl „Weiß ich nicht – die KI erkennt das Fach“ (kein echtes Fach) */
const KI_FACH = "__ki";
export type Kurs = { id: number; name: string; fach: string };
/** Was die Seite vom Stapel braucht (aus lib/stoff-bau.ts StoffBauEintrag) */
export type BauStand = {
  id: number;
  status: string;
  fehler: string | null;
  geplant: boolean;
  seitenAlle: number;
  seitenFertig: number;
  /** erste fertige Seite und ihr Thema; href = die echte Lernseite, wenn sie schon sichtbar ist (sonst die Vorschau) */
  ersteSeite: { id: number; titel: string; themaId: string; themaStatus: string; kursId: number | null; href?: string } | null;
};

type Datei = { name: string; prozent: number; id?: number; fehler?: string };

const TEXT_MIN = 20;
const LAEUFT = new Set(["plant", "baut", "denkt"]);

/** Ziele in der Leiste (wie components/Tour.tsx): oben am Computer, unten am Handy */
const ZIELE: Record<string, string[]> = {
  lernen: ['.kopf-nav [data-menue="lernen"] > button', '.unten-leiste [data-menue="lernen"]'],
  gruppen: ['.kopf-nav [data-menue="gruppen"] > button', '.unten-leiste [data-menue="gruppen"]'],
  unterricht: ['.kopf-nav [data-menue="unterricht"] > button', '.unten-leiste [data-menue="unterricht"]'],
  stoff: ['.kopf-nav [data-menue="stoff"] > button', '.unten-leiste [data-menue="stoff"]'],
  tutor: ['.kopf-nav a[href="/tutor"]', '.unten-leiste a[href="/tutor"]'],
  hochladen: ['.kopf-nav a[href="/hochladen"]', '.unten-leiste a[href="/hochladen"]'],
};

/** Den Punkt in der Leiste leuchten lassen, solange der Tipp offen ist */
function useLeuchten(ziel: string | null) {
  useEffect(() => {
    if (!ziel) return;
    const el = (ZIELE[ziel] ?? [])
      .map((s) => document.querySelector<HTMLElement>(s))
      .find((e) => e && e.getClientRects().length > 0);
    if (!el) return;
    el.classList.add("ers-leuchtet");
    return () => el.classList.remove("ers-leuchtet");
  }, [ziel]);
}

/** Gemerkter Schritt – aber nie weiter als der Stand trägt (z. B. langer Text wird nicht gemerkt: dann beim Stoff) */
function startSchritt(e: ErsteSeiteEntwurf | null, lehrkraft: boolean, faecher: Fach[]): number {
  if (!e) return 0;
  const letzter = lehrkraft ? 1 : 2;
  const fachOk = e.fach === KI_FACH ? !lehrkraft : faecher.some((f) => f.slug === e.fach);
  if (!fachOk) return 0;
  const stoffOk = e.erlaubt && (e.dateien.length > 0 || (e.mitText && e.text.trim().length >= TEXT_MIN));
  return Math.min(e.schritt, stoffOk ? letzter : 1);
}

export default function Assistent({
  lehrkraft,
  faecher,
  kurse,
  arten,
  accept,
  maxMb,
  einwilligungFehlt,
  gesperrt,
  bau,
  entwurf,
  seitenLink,
}: {
  lehrkraft: boolean;
  faecher: Fach[];
  kurse: Kurs[];
  arten: readonly string[];
  accept: string;
  maxMb: number;
  einwilligungFehlt: boolean;
  /** Grund, warum gerade nicht gebaut werden kann (Limit, Kostenbremse …) */
  gesperrt: string | null;
  bau: BauStand | null;
  /** gemerkter Stand des Assistenten (nach dem Neuladen dort weitermachen) */
  entwurf: ErsteSeiteEntwurf | null;
  seitenLink: string;
}) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const sie = lehrkraft;
  const ent = entwurf;
  const [schritt, setSchritt] = useState(() => startSchritt(ent, lehrkraft, faecher));
  const [fach, setFach] = useState(ent && (ent.fach === KI_FACH || faecher.some((f) => f.slug === ent.fach)) ? ent.fach : "");
  const [kurs, setKurs] = useState(ent && kurse.some((k) => String(k.id) === ent.kurs) ? ent.kurs : "");
  const [erlaubt, setErlaubt] = useState(ent?.erlaubt ?? false);
  const [dateien, setDateien] = useState<Datei[]>(() => (ent?.dateien ?? []).map((d) => ({ name: d.name, prozent: 100, id: d.id })));
  const [laedt, setLaedt] = useState(false);
  const [text, setText] = useState(ent?.text ?? "");
  const [mitText, setMitText] = useState(ent?.mitText ?? false);
  const [wofuer, setWofuer] = useState(ent?.wofuer ?? "");
  const [datum, setDatum] = useState(ent?.datum ?? "");
  const [zeit, setZeit] = useState(ent?.zeit ?? "");
  // KI-Einwilligung da (oder eben im Hinweis vor dem Dateiwähler gegeben)
  const [ki, setKi] = useState(!einwilligungFehlt);
  const [fehler, setFehler] = useState("");
  const [tipp, setTipp] = useState(0);
  const [frei, setFrei] = useState(false);
  const [laeuft, starten] = useTransition();
  const eingabe = useRef<HTMLInputElement>(null);

  // Stapel aus diesem Tutorial: bauen bzw. fertig zeigen (nach dem Neuladen geht es dort weiter)
  const bauLaeuft = Boolean(bau && LAEUFT.has(bau.status));
  const bauFehler = Boolean(bau && (bau.status === "fehler" || bau.status === "verworfen"));
  const [neuStart, setNeuStart] = useState(false);
  const zeigeBau = Boolean(bau) && !neuStart;

  useEffect(() => {
    if (!bauLaeuft || neuStart) return;
    const i = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(i);
  }, [bauLaeuft, neuStart, router]);

  // Stand merken (kurz nach jeder Änderung), solange noch nicht gebaut wird – auch gleich beim Öffnen, damit Heute
  // nicht wieder mit dem Start-Fenster von vorn beginnt
  const merken = !zeigeBau && !gesperrt;
  const ids = dateien.filter((d) => d.id).map((d) => d.id!);
  const fertigeDateien = dateien.filter((d) => d.id).map((d) => ({ id: d.id!, name: d.name }));
  const entwurfJetzt = JSON.stringify({ schritt, fach, kurs, erlaubt, dateien: fertigeDateien, mitText, text: text.length <= 4000 ? text : "", wofuer, datum, zeit });
  useEffect(() => {
    if (!merken) return;
    const z = setTimeout(() => void ersteSeiteEntwurfMerken(JSON.parse(entwurfJetzt) as ErsteSeiteEntwurf).catch(() => {}), 600);
    return () => clearTimeout(z);
  }, [merken, entwurfJetzt]);

  const tipps = lehrkraft ? t.tippsLehrkraft : t.tippsSchueler;
  useLeuchten(zeigeBau && bauLaeuft ? tipps[tipp % tipps.length].ziel : null);

  const textOk = text.trim().length >= TEXT_MIN;
  const stoffOk = erlaubt && !laedt && (ids.length > 0 || (mitText && textOk));
  const kursWahl = kurse.filter((k) => !fach || k.fach === fach);
  const schritte = lehrkraft ? ["fach", "stoff"] : ["fach", "stoff", "wofuer"];
  const gesamt = schritte.length + 2;
  const fortText = (n: number) => (sie ? t.fortSie(n, gesamt) : t.fort(n, gesamt));

  async function dazu(liste: FileList | null) {
    if (!liste?.length) return;
    setLaedt(true);
    const start = dateien.length;
    for (const [j, roh] of [...liste].entries()) {
      const datei = await verkleinern(roh, { immer: !lehrkraft });
      const hier = start + j;
      setDateien((d) => [...d, { name: datei.name, prozent: 0 }]);
      const setzen = (x: Partial<Datei>) => setDateien((d) => d.map((y, k) => (k === hier ? { ...y, ...x } : y)));
      if (datei.size > maxMb * 1024 * 1024) {
        setzen({ fehler: t.stoff.zuGross(maxMb) });
        continue;
      }
      const p = new URLSearchParams({ name: datei.name, urheberrecht: "1", ...(lehrkraft ? {} : { selbst: "1" }) });
      const r = await hochladen(datei, `/api/material/hochladen?${p}`, (prozent) => setzen({ prozent }));
      setzen({ prozent: 100, id: r.ok ? r.id : undefined, fehler: r.ok ? undefined : r.text });
    }
    setLaedt(false);
    if (eingabe.current) eingabe.current.value = "";
  }

  function bauenStarten() {
    setFehler("");
    starten(async () => {
      if (!ki) return;
      const r = await ersteSeiteStarten({
        // „Weiß ich nicht“ (nur Schüler:innen): ohne Fach – die KI erkennt es aus dem Material
        fach: fach === KI_FACH ? "" : fach,
        kursId: kurs ? Number(kurs) : null,
        materialIds: ids,
        text: mitText && textOk ? text : "",
        wofuer: wofuer && wofuer !== t.wofuer.keins ? wofuer : "",
        pruefungNeu: !lehrkraft && fach !== KI_FACH && wofuer && wofuer !== t.wofuer.keins && datum ? { art: wofuer, datum, zeit } : null,
      });
      if (!r.ok) return setFehler(m(r.text) ?? r.text);
      setNeuStart(false);
      router.refresh();
    });
  }

  const spaeter = (
    <button type="button" className="ers-spaeter" onClick={() => starten(async () => (await ersteSeiteSpaeter(), router.push("/")))}>
      {t.spaeter}
    </button>
  );
  const kopf = (n: number) => (
    <div className="ers-fort" data-test="es-fort">
      <span>{fortText(n)}</span>
      <span className="ers-balken" aria-hidden>
        <i style={{ width: `${(n / gesamt) * 100}%` }} />
      </span>
      {spaeter}
    </div>
  );

  // ---------- gesperrt (Limit, Kostenbremse, KI fehlt) ----------
  if (gesperrt && !zeigeBau) {
    return (
      <section className="ers-karte stapel" data-test="es-gesperrt">
        <h1 className="ers-frage">{t.gesperrt.titel}</h1>
        <p className="meldung fehler">{m(gesperrt)}</p>
        <div className="reihe">
          <Link href="/?tour=1" className="knopf lime" onClick={() => void ersteSeiteFertig()}>
            {t.gesperrt.tour}
          </Link>
          {spaeter}
        </div>
      </section>
    );
  }

  // ---------- Bauen und Fertig ----------
  if (zeigeBau && bau) {
    if (bauFehler) {
      return (
        <section className="ers-karte stapel" data-test="es-fehler">
          {kopf(gesamt - 1)}
          <h1 className="ers-frage">{t.bau.fehler}</h1>
          {bau.fehler && <p className="meldung fehler">{m(bau.fehler)}</p>}
          <div className="reihe">
            <button type="button" className="knopf lime" onClick={() => (setNeuStart(true), setSchritt(0))}>
              {t.bau.nochmal}
            </button>
          </div>
        </section>
      );
    }
    if (bauLaeuft) {
      const stufe = !bau.geplant ? 0 : bau.seitenFertig === 0 ? 2 : 3;
      const tp = tipps[tipp % tipps.length];
      return (
        <section className="ers-karte stapel" data-test="es-bau" aria-live="polite">
          {kopf(gesamt - 1)}
          <h1 className="ers-frage">{sie ? t.bau.frageSie : t.bau.frage}</h1>
          <ol className="ers-stufen">
            {t.bau.stufen.map((s, i) => (
              <li key={s} className={i < stufe || (i === 1 && bau.geplant) ? "fertig" : i === stufe ? "laeuft" : ""}>
                <span className="ers-punkt" aria-hidden>
                  {i < stufe || (i === 1 && bau.geplant) ? <Ikon name="haken" groesse={14} strich={2.6} /> : null}
                </span>
                {s}
              </li>
            ))}
          </ol>
          {bau.geplant && bau.seitenAlle > 0 && <p className="leise klein">{t.bau.seiten(bau.seitenFertig, bau.seitenAlle)}</p>}
          <div className="ers-warten" data-test="es-tipp" data-ziel={tp.ziel}>
            <div className="ers-warten-kopf">
              <span>{sie ? t.bau.waehrendSie(tipp % tipps.length + 1, tipps.length) : t.bau.waehrend(tipp % tipps.length + 1, tipps.length)}</span>
              <span className="ers-punkte" aria-hidden>
                {tipps.map((x, i) => (
                  <i key={x.ziel} className={i === tipp % tipps.length ? "an" : ""} />
                ))}
              </span>
            </div>
            <h2>{tp.titel}</h2>
            <p className="leise">{tp.text}</p>
            <div>
              <button type="button" className="knopf hell klein" onClick={() => setTipp((x) => x + 1)}>
                {t.bau.naechster}
              </button>
            </div>
          </div>
          <p className="leise klein">{sie ? t.bau.wegSie : t.bau.weg}</p>
        </section>
      );
    }
    // fertig
    const s = bau.ersteSeite;
    const kursName = s?.kursId ? kurse.find((k) => k.id === s.kursId)?.name : kurs ? kurse.find((k) => String(k.id) === kurs)?.name : undefined;
    const schonFrei = frei || s?.themaStatus === "freigegeben";
    return (
      <section className="ers-karte ers-fertig stapel" data-test="es-fertig">
        {kopf(gesamt)}
        <div className="sticker lime gerade ers-feier">
          <span className="ers-zaehler">
            <Ikon name="haken" groesse={16} strich={2.6} />
          </span>
          <h1 className="ers-frage">{sie ? t.fertig.titelSie : t.fertig.titel}</h1>
          {s && (
            <p className="ers-fertig-titel" data-test="es-fertig-titel">
              <b>{s.titel}</b>
            </p>
          )}
          <p>{sie ? t.fertig.textSie : t.fertig.text}</p>
          {s && (
            <div className="reihe">
              {/* PA-004: ein Hauptknopf – die Seite selbst; „Zur Startseite“ und „Noch eine“ stehen leise darunter */}
              <Link
                href={s.href ?? `${seitenLink}${s.id}`}
                className="knopf"
                data-test="es-ansehen"
                aria-label={`${t.fertig.ansehen}: ${s.titel}`}
                onClick={() => {
                  if (!lehrkraft) void ersteSeiteFertig();
                }}
              >
                {t.fertig.ansehen}
              </Link>
              {lehrkraft && (
                <Link href={`/baukasten/${s.id}`} className="knopf hell">
                  {t.fertig.bearbeiten}
                </Link>
              )}
            </div>
          )}
        </div>
        {lehrkraft && s && (
          <div className="panel stapel" style={{ gap: 10 }} data-test="es-freigeben">
            {schonFrei ? (
              <p className="meldung ok">{t.fertig.freigegeben}</p>
            ) : (
              <>
                <b>{t.fertig.freigebenFrage}</b>
                <p className="leise">{t.fertig.freigebenText}</p>
                {fehler && <p className="meldung fehler">{fehler}</p>}
                <div className="reihe">
                  <button
                    type="button"
                    className="knopf lime"
                    disabled={laeuft}
                    onClick={() =>
                      starten(async () => {
                        const r = await ersteSeiteFreigeben(s.themaId, s.kursId ?? (kurs ? Number(kurs) : null));
                        if (!r.ok) return setFehler(m(r.text) ?? r.text);
                        setFrei(true);
                        router.refresh();
                      })
                    }
                  >
                    {kursName ? t.fertig.freigeben(kursName) : t.fertig.freigebenOhne}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        <div className="reihe">
          <button type="button" className="ers-spaeter" data-test="es-abschluss" onClick={() => starten(async () => (await ersteSeiteFertig(), router.push("/")))}>
            {t.fertig.zuHeute}
          </button>
          <Link href={lehrkraft ? "/unterricht/stoff/hochladen" : "/hochladen"} className="ers-spaeter" data-test="es-mehr" onClick={() => void ersteSeiteFertig()}>
            {t.fertig.mehr}
          </Link>
        </div>
      </section>
    );
  }

  // ---------- Fragen vor dem Bauen ----------
  const was = schritte[schritt];
  const weiter = (ok: boolean) => (
    <div className="reihe ers-knoepfe">
      {schritt > 0 && (
        <button type="button" className="knopf geist" onClick={() => setSchritt((x) => x - 1)}>
          {t.zurueck}
        </button>
      )}
      <button type="button" className="knopf lime" data-test="es-weiter" disabled={!ok} onClick={() => setSchritt((x) => x + 1)}>
        {t.weiter}
      </button>
    </div>
  );
  const startKnopf = (
    <>
      {fehler && (
        <p className="meldung fehler" data-test="es-meldung">
          {fehler}
          <KiZustimmenLink text={fehler} />
        </p>
      )}
      <div className="reihe ers-knoepfe">
        <button type="button" className="knopf geist" onClick={() => setSchritt((x) => x - 1)}>
          {t.zurueck}
        </button>
        <button type="button" className="knopf lime gross" data-test="es-bauen" disabled={!ki || laeuft || !stoffOk} onClick={bauenStarten}>
          <Ikon name="funken" />
          {laeuft ? t.bauenLaeuft : t.bauen}
        </button>
      </div>
    </>
  );

  return (
    <section className="ers-karte stapel" data-test={`es-${was}`}>
      {kopf(schritt + 1)}
      {was === "fach" && (
        <>
          <h1 className="ers-frage">{sie ? t.fach.frageSie : t.fach.frage}</h1>
          <p className="leise">{sie ? t.fach.subSie : t.fach.sub}</p>
          {faecher.length === 0 ? (
            <p className="meldung fehler">{t.fach.keineFaecher}</p>
          ) : (
            <div className="ers-chips" role="group" aria-label={t.fach.frage}>
              {faecher.map((f) => (
                <button key={f.slug} type="button" className="ers-chip" aria-pressed={fach === f.slug} onClick={() => (setFach(f.slug), setKurs(""))}>
                  {f.name}
                </button>
              ))}
              {!lehrkraft && (
                <button type="button" className="ers-chip" aria-pressed={fach === KI_FACH} data-test="es-fach-ki" onClick={() => setFach(KI_FACH)}>
                  {t.fach.weissNicht}
                </button>
              )}
            </div>
          )}
          {!lehrkraft && fach === KI_FACH && <p className="leise klein">{t.fach.weissNichtText}</p>}
          {lehrkraft && fach && (
            <div className="feld" style={{ maxWidth: 420 }}>
              <label htmlFor="es-kurs">{t.fach.kurs}</label>
              <Auswahl id="es-kurs" className="eingabe" value={kurs} onChange={(e) => setKurs(e.target.value)}>
                <option value="">{t.fach.keinKurs}</option>
                {kursWahl.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </Auswahl>
            </div>
          )}
          {weiter(Boolean(fach))}
        </>
      )}

      {was === "stoff" && (
        <>
          <h1 className="ers-frage">{sie ? t.stoff.frageSie : t.stoff.frage}</h1>
          <p className="leise">{sie ? t.stoff.subSie : t.stoff.sub}</p>
          {/* KI-Hinweis VOR dem Dateiwähler: schon das Hochladen braucht die Einwilligung (danach nicht mehr) */}
          {!ki && <KiZustimmen testId="es-ki-zustimmen" fertig={() => setKi(true)} />}
          <label className="haken">
            <input type="checkbox" id="es-recht" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} />
            <span>
              {t.stoff.recht} <span className="leise klein">{t.stoff.regeln}</span>
            </span>
          </label>
          <div className="ers-kacheln">
            <label className={`ers-kachel${ids.length ? " an" : ""}${!erlaubt || !ki ? " aus" : ""}`}>
              <span className="ers-sym">
                <Ikon name="kamera" />
              </span>
              <b>{t.stoff.foto}</b>
              <small>{sie ? t.stoff.fotoKleinSie : t.stoff.fotoKlein}</small>
              <input ref={eingabe} id="es-dateien" type="file" multiple accept={accept} disabled={!erlaubt || !ki || laedt} className="sr-only" onChange={(e) => dazu(e.target.files)} />
            </label>
            <button type="button" className={`ers-kachel${mitText ? " an" : ""}`} aria-pressed={mitText} disabled={!erlaubt || !ki} onClick={() => setMitText((x) => !x)}>
              <span className="ers-sym">
                <Ikon name="stift" />
              </span>
              <b>{t.stoff.text}</b>
              <small>{t.stoff.textKlein}</small>
            </button>
          </div>
          {dateien.length > 0 && (
            <ul className="einfach-liste klein" data-test="es-dateiliste">
              {dateien.map((d, i) => (
                <li key={i}>
                  {d.name}: {d.fehler ? (
                    <span className="fehler-text">
                      {m(d.fehler)}
                      <KiZustimmenLink text={d.fehler} />
                    </span>
                  ) : d.id ? `✓ ${t.stoff.fertig}` : t.stoff.laedt(d.prozent)}
                </li>
              ))}
            </ul>
          )}
          {!lehrkraft && <p className="leise klein">{t.stoff.fotoHinweis}</p>}
          {mitText && (
            <textarea id="es-text" className="eingabe" rows={6} maxLength={100_000} value={text} placeholder={t.stoff.textPlatzhalter} onChange={(e) => setText(e.target.value)} />
          )}
          {lehrkraft ? startKnopf : weiter(stoffOk)}
        </>
      )}

      {was === "wofuer" && (
        <>
          <h1 className="ers-frage">{t.wofuer.frage}</h1>
          <p className="leise">{t.wofuer.sub}</p>
          <div className="ers-chips" role="group" aria-label={t.wofuer.frage}>
            {[...arten.filter((a) => a !== "Sonstiges"), t.wofuer.keins].map((a) => (
              <button key={a} type="button" className="ers-chip" aria-pressed={wofuer === a} onClick={() => setWofuer(wofuer === a ? "" : a)}>
                {a}
              </button>
            ))}
          </div>
          {wofuer && wofuer !== t.wofuer.keins && fach !== KI_FACH && (
            <div className="reihe" style={{ alignItems: "end" }}>
              <div className="feld">
                <label htmlFor="es-datum">{t.wofuer.datum}</label>
                <input id="es-datum" className="eingabe" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} />
              </div>
              <div className="feld">
                <label htmlFor="es-zeit">{t.wofuer.zeit}</label>
                <input id="es-zeit" className="eingabe" type="time" value={zeit} onChange={(e) => setZeit(e.target.value)} />
              </div>
            </div>
          )}
          {startKnopf}
        </>
      )}
    </section>
  );
}
