"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import Auswahl from "@/components/Auswahl";
import { STUFEN, stufeAusNameText } from "@/lib/stufen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { fachNeuAktion, klasseNeuAktion, kursNeuAktion, themaNeuAktion, type Ergebnis } from "./aktionen";

type Daten = {
  faecher: { slug: string; name: string }[];
  klassen: { id: number; name: string }[];
  lehrkraefte: { id: string; name: string }[];
};
type Art = "fach" | "thema" | "klasse" | "kurs";

/**
 * „+ Neu“ im Admin: alles anlegen, ohne den Admin zu verlassen.
 * Fach, Thema, Klasse und Kurs als kleines Fenster; Stoff hochladen, Person, Einladung und Prüfung führen auf ihre Seite.
 * Von außen öffnen: ?neu=kurs&klasse=15 oder ?neu=thema&fach=mathematik
 */
export default function NeuMenue({ daten }: { daten: Daten }) {
  const sp = useSearchParams();
  const t = TEXTE[useSprache()].neuMenue;
  const [offen, setOffen] = useState(false);
  const [art, setArt] = useState<Art | null>(null);
  const [vorgabe, setVorgabe] = useState<Record<string, string>>({});
  const menue = useRef<HTMLDivElement>(null);

  // ?neu=… öffnet gleich das passende Fenster
  useEffect(() => {
    const n = sp.get("neu");
    if (n === "fach" || n === "thema" || n === "klasse" || n === "kurs") {
      const v = { fach: sp.get("fach") ?? "", klasse: sp.get("klasse") ?? "" };
      const t = setTimeout(() => {
        setVorgabe(v);
        setArt(n);
      });
      return () => clearTimeout(t);
    }
  }, [sp]);

  useEffect(() => {
    if (!offen) return;
    const weg = (e: PointerEvent) => !menue.current?.contains(e.target as Node) && setOffen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOffen(false);
    document.addEventListener("pointerdown", weg);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", weg);
      document.removeEventListener("keydown", esc);
    };
  }, [offen]);

  const fenster = (a: Art) => {
    setOffen(false);
    setVorgabe({});
    setArt(a);
  };

  return (
    <div className="neu-menue" ref={menue}>
      <button type="button" className="knopf neu-knopf" aria-haspopup="menu" aria-expanded={offen} onClick={() => setOffen((o) => !o)}>
        {t.knopf}
      </button>
      {offen && (
        <div className="neu-liste" role="menu">
          <button type="button" role="menuitem" onClick={() => fenster("fach")}>
            <b>{t.fach}</b> <span>{t.fachBsp}</span>
          </button>
          <Link role="menuitem" href="/admin/hochladen" className="lime" onClick={() => setOffen(false)}>
            <b>{t.hochladen}</b> <span>{t.hochladenUnter}</span>
          </Link>
          <button type="button" role="menuitem" onClick={() => fenster("thema")}>
            <b>{t.thema}</b> <span>{t.themaUnter}</span>
          </button>
          <button type="button" role="menuitem" onClick={() => fenster("klasse")}>
            <b>{t.klasse}</b> <span>{t.klasseBsp}</span>
          </button>
          <button type="button" role="menuitem" onClick={() => fenster("kurs")}>
            <b>{t.kurs}</b> <span>{t.kursUnter}</span>
          </button>
          <Link role="menuitem" href="/admin/einladungen" onClick={() => setOffen(false)}>
            <b>{t.person}</b> <span>{t.personUnter}</span>
          </Link>
          <Link role="menuitem" href="/admin/pruefungen#neu" onClick={() => setOffen(false)}>
            <b>{t.pruefung}</b>
          </Link>
        </div>
      )}
      {art && <Fenster key={art + JSON.stringify(vorgabe)} art={art} daten={daten} vorgabe={vorgabe} zu={() => setArt(null)} />}
    </div>
  );
}

const AKTION = { fach: fachNeuAktion, thema: themaNeuAktion, klasse: klasseNeuAktion, kurs: kursNeuAktion };

function Fenster({ art, daten, vorgabe, zu }: { art: Art; daten: Daten; vorgabe: Record<string, string>; zu: () => void }) {
  const router = useRouter();
  const sprache = useSprache();
  const t = TEXTE[sprache].neuMenue;
  const stufeName = TEXTE[sprache].stufeName;
  const m = useMeldung();
  const dialog = useRef<HTMLDialogElement>(null);
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(AKTION[art], null);
  const [klassenName, setKlassenName] = useState("");

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);
  // nach dem Anlegen gleich zur neuen Seite
  useEffect(() => {
    if (e?.ok && e.link) {
      dialog.current?.close();
      router.push(e.link);
      router.refresh();
    }
  }, [e, router]);

  const erkannt = stufeAusNameText(klassenName)?.replace(/^(\d+)\. Klasse$/, (_, n: string) => stufeName(Number(n)));
  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby="neu-titel" onClose={zu} onCancel={zu}>
      <form action={aktion} className="stapel" style={{ gap: 16 }}>
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2 id="neu-titel">{t.titel[art]}</h2>
          <button type="button" className="rund" aria-label={t.schliessen} onClick={() => dialog.current?.close()}>
            ×
          </button>
        </div>

        {art === "fach" && (
          <div className="feld">
            <label htmlFor="neu-name">{t.name}</label>
            <input id="neu-name" name="name" className="eingabe" placeholder={t.fachBsp} maxLength={40} required autoFocus />
          </div>
        )}

        {art === "thema" && (
          <>
            <div className="formular-raster">
              <div className="feld">
                <label htmlFor="neu-fach">{t.fach}</label>
                <Auswahl id="neu-fach" name="fach" className="eingabe" defaultValue={vorgabe.fach || daten.faecher[0]?.slug}>
                  {daten.faecher.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                    </option>
                  ))}
                </Auswahl>
              </div>
              <div className="feld">
                <label htmlFor="neu-stufe">{t.fuerKlasse}</label>
                <Auswahl id="neu-stufe" name="stufe" className="eingabe" defaultValue="">
                  <option value="">{t.alleKlassen}</option>
                  {STUFEN.map((s) => (
                    <option key={s} value={s}>
                      {stufeName(s)}
                    </option>
                  ))}
                </Auswahl>
              </div>
            </div>
            <div className="feld">
              <label htmlFor="neu-titel-feld">{t.titelFeld}</label>
              <input id="neu-titel-feld" name="titel" className="eingabe" placeholder={t.titelBsp} maxLength={120} required autoFocus />
            </div>
            <p className="leise klein">{t.themaHinweis}</p>
          </>
        )}

        {art === "klasse" && (
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="neu-klasse">{t.name}</label>
              <input id="neu-klasse" name="name" className="eingabe" placeholder={t.klasseBsp} maxLength={40} required autoFocus value={klassenName} onChange={(x) => setKlassenName(x.target.value)} />
              <span className="hilfe">{erkannt ? t.erkannt(erkannt) : t.erkennen}</span>
            </div>
            <div className="feld">
              <label htmlFor="neu-kstufe">{t.stufe}</label>
              <Auswahl id="neu-kstufe" name="stufe" className="eingabe" defaultValue="">
                <option value="">{t.ausNamen}</option>
                {STUFEN.map((s) => (
                  <option key={s} value={s}>
                    {stufeName(s)}
                  </option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="neu-schuljahr">{t.schuljahr}</label>
              <input id="neu-schuljahr" name="schuljahr" className="eingabe" placeholder={t.schuljahrBsp} maxLength={20} />
            </div>
          </div>
        )}

        {art === "kurs" && (
          <>
            <div className="formular-raster">
              <div className="feld">
                <label htmlFor="neu-kfach">{t.fach}</label>
                <Auswahl id="neu-kfach" name="fach" className="eingabe" defaultValue={vorgabe.fach || daten.faecher[0]?.slug}>
                  {daten.faecher.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                    </option>
                  ))}
                </Auswahl>
              </div>
              <div className="feld">
                <label htmlFor="neu-kklasse">{t.klasse}</label>
                <Auswahl id="neu-kklasse" name="klasse" className="eingabe" defaultValue={vorgabe.klasse || String(daten.klassen[0]?.id ?? "")}>
                  {daten.klassen.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </Auswahl>
              </div>
            </div>
            <div className="feld">
              <label htmlFor="neu-klehrkraft">{t.lehrkraft}</label>
              <Auswahl id="neu-klehrkraft" name="lehrkraft" className="eingabe" defaultValue="">
                <option value="">{t.keineLehrkraft}</option>
                {daten.lehrkraefte.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Auswahl>
            </div>
            {daten.klassen.length === 0 && <p className="meldung fehler klein">{t.keineKlasse}</p>}
          </>
        )}

        {e && !e.ok && (
          <p className="meldung fehler klein" role="alert">
            {m(e.text)}
          </p>
        )}
        <div className="reihe" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="knopf geist" onClick={() => dialog.current?.close()}>
            {t.abbrechen}
          </button>
          <button type="submit" className="knopf" disabled={laeuft}>
            {laeuft ? t.legtAn : t.anlegen}
          </button>
        </div>
      </form>
    </dialog>
  );
}
