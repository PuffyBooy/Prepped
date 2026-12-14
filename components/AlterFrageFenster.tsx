"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { altersFrageBeantworten } from "@/app/konto/eltern-aktionen";
import ElternBereich from "@/components/ElternBereich";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";
import type { ElternAnzeige } from "@/lib/eltern";

/** Hier nie: Anmelden/Registrieren, Rechtliches, Eltern-Links (die Seiten müssen ohne Fenster lesbar bleiben) */
const OHNE = /^(?:\/en)?\/(?:login|registrieren|datenschutz|impressum|nutzungsbedingungen|eltern|email-bestaetigen|passwort-neu|passwort-vergessen|einladung|kontakt)(?:\/|$)/;

/**
 * „Bist du mindestens 14?“ für ältere Schüler-Konten, die die Frage noch nie beantwortet haben (user.mind14 = null).
 * Neue Konten beantworten sie beim Registrieren bzw. bei „Fast fertig“ (Pflicht). Fast alles in Prepped ist KI –
 * unter 14 braucht sie das OK der Eltern (lib/eltern.ts).
 *
 * app/layout.tsx zeigt das Fenster nur für Schüler:innen (Rolle „mitglied“), nicht in der Demo, nicht beim
 * „Als Nutzer ansehen“ und nur, solange mind14 null ist. Als echtes Fenster (<dialog> mit showModal) über der Seite:
 *   - Schritt 1: Ja/Nein – ohne Antwort kein Schließen (kein X, Escape tut nichts).
 *   - „Ja“ → mind14 = true, Fenster zu, Seite frisch (KI-Sperren auf der Seite fallen weg).
 *   - „Nein“ → mind14 = false, Schritt 2: Eltern-Adresse (components/ElternBereich.tsx, kompakt) und „Später“.
 * Dieselben Server-Aktionen wie Konto und Tutor (app/konto/eltern-aktionen.ts).
 */
export default function AlterFrageFenster({ start }: { start: ElternAnzeige | null }) {
  const t = TEXTE[useSprache()].eltern;
  const m = useMeldung();
  const router = useRouter();
  const pfad = usePathname() ?? "/";
  const dialog = useRef<HTMLDialogElement>(null);
  const [stand, setStand] = useState<ElternAnzeige | null>(start);
  const [zu, setZu] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  // absichtlich geschlossen (nach „Ja“ oder „Später“) – sonst öffnet onClose das Fenster wieder
  const absichtlich = useRef(false);

  // Nach einer Antwort lädt die Server-Aktion das Layout neu (revalidatePath) – dann kommt start = null. Das Fenster
  // bleibt trotzdem (der Stand hier gilt), damit nach „Nein“ der Eltern-Schritt stehen bleibt. Wird mind14 später wieder
  // null (z. B. vom Admin zurückgesetzt), kommt die Frage neu.
  const [vorher, setVorher] = useState(start);
  if (start !== vorher) {
    setVorher(start);
    if (start) {
      setStand(start);
      setZu(false);
    }
  }

  const sichtbar = Boolean(stand) && !zu && !OHNE.test(pfad);
  const frage = stand?.mind14 === null;

  useEffect(() => {
    const d = dialog.current;
    if (sichtbar && d && !d.open) d.showModal();
  }, [sichtbar]);

  useEffect(() => {
    if (sichtbar) absichtlich.current = false;
  }, [sichtbar]);

  function schliessen() {
    absichtlich.current = true;
    dialog.current?.close();
    setZu(true);
    router.refresh();
  }

  function antworten(ja: boolean) {
    setFehler(null);
    starten(async () => {
      const r = await altersFrageBeantworten(ja).catch(() => null);
      if (!r) return setFehler("Das hat nicht geklappt. Versuch es bitte nochmal.");
      if (r.stand) setStand(r.stand);
      if (!r.ok) return setFehler(r.text);
      if (ja) schliessen();
    });
  }

  if (!sichtbar || !stand) return null;
  return (
    <dialog
      ref={dialog}
      className="admin-dialog alter-dialog"
      aria-labelledby="alterfrage-titel"
      data-test="alter-frage"
      data-schritt={frage ? "frage" : "eltern"}
      // Escape schließt erst, wenn die Frage beantwortet ist
      onCancel={(e) => {
        e.preventDefault();
        if (!frage) schliessen();
      }}
      // Manche Browser schließen nach zweimal Escape trotzdem – ohne Antwort gleich wieder öffnen
      onClose={() => {
        if (absichtlich.current) return;
        if (frage) dialog.current?.showModal();
        else schliessen();
      }}
    >
      <div className="stapel alter-dialog-innen">
        {frage ? (
          <>
            <span className="alter-dialog-bild" aria-hidden="true">
              👋
            </span>
            <h2 id="alterfrage-titel">{t.fensterTitel}</h2>
            <p>{t.fensterText}</p>
            <div className="alter-dialog-knoepfe">
              <button type="button" className="knopf" id="alterfrage-ja" disabled={laeuft} onClick={() => antworten(true)}>
                {t.ja}
              </button>
              <button type="button" className="knopf geist" id="alterfrage-nein" disabled={laeuft} onClick={() => antworten(false)}>
                {t.nein}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="alterfrage-titel">{t.fensterElternTitel}</h2>
            <p>{t.fensterElternText}</p>
            <ElternBereich start={stand} imTutor />
            <p className="leise klein">{t.fensterKonto}</p>
            <div className="alter-dialog-knoepfe">
              <button type="button" className="knopf geist" id="alterfrage-spaeter" onClick={schliessen}>
                {t.spaeter}
              </button>
            </div>
          </>
        )}
        {fehler && (
          <p className="meldung fehler klein" role="alert">
            {m(fehler)}
          </p>
        )}
      </div>
    </dialog>
  );
}
