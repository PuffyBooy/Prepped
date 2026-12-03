"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import PruefungThemenWahl, { type ThemaZurWahl } from "@/components/PruefungThemenWahl";
import {
  gruppeAnlegenAktion,
  gruppeBeitretenAktion,
  gruppeLoeschenAktion,
  gruppenAdminAktion,
  gruppenCodeNeuAktion,
  gruppenPruefungAktion,
  gruppenPruefungLoeschenAktion,
  gruppenRechteAktion,
  gruppeUmbenennenAktion,
  gruppeVerknuepfenAktion,
  gruppeVerlassenAktion,
  mitgliedEntfernenAktion,
  type Ergebnis,
} from "./aktionen";

/** Server-Funktion ausführen, Ergebnis zeigen, Seite neu laden (mit Ziel leitet die Server-Funktion selbst weiter). */
function useAktion() {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  function ausfuehren(aktion: () => Promise<Ergebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }
  return { laeuft, ergebnis, ausfuehren };
}

function Meldung({ ergebnis }: { ergebnis: Ergebnis | null }) {
  if (!ergebnis) return null;
  return (
    <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
      {ergebnis.text}
    </p>
  );
}

/**
 * „Neue Gruppe“: nur ein Name – wer sie anlegt, ist Gruppen-Admin.
 * `gross`: große Karte „Gruppe gründen“ mit lime Knopf (oben auf /gruppen, solange es noch keine Gruppe gibt)
 */
export function NeueGruppe({ id = "neue-gruppe", gross = false }: { id?: string; gross?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppeAnlegenAktion, null);
  const feld = (
    <input
      className="eingabe"
      name="name"
      placeholder="z. B. Lerngruppe Mathe"
      aria-label="Name der Gruppe"
      minLength={2}
      maxLength={60}
      required
      style={gross ? undefined : { maxWidth: 320 }}
    />
  );
  if (gross)
    return (
      <form className="panel stapel start-karte" action={aktion} id={id} data-test="gruppe-gruenden">
        <span className="ikon-kachel lime" aria-hidden>
          <Ikon name="plus" />
        </span>
        <h2>Gruppe gründen</h2>
        <p className="leise">Für deine Lerngruppe oder ein Projekt. Danach lädst du die anderen mit einem Code ein.</p>
        {feld}
        <button className="knopf lime" type="submit" disabled={laeuft}>
          {laeuft ? "Einen Moment …" : (<><Ikon name="plus" groesse={18} /> Gruppe gründen</>)}
        </button>
        <Meldung ergebnis={ergebnis} />
      </form>
    );
  return (
    <form className="panel stapel" action={aktion} id={id} style={{ gap: 10 }}>
      <h2>Neue Gruppe</h2>
      <p className="leise klein">Für eure Lerngruppe, eine Klasse ohne Lehrkraft oder ein Projekt. Du bist danach Gruppen-Admin und lädst die anderen ein.</p>
      <div className="reihe">
        {feld}
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? "Einen Moment …" : "Gruppe anlegen"}
        </button>
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/**
 * „Code einlösen“: Code einer Gruppe oder Klasse (oder Zugangscode einer Einladung).
 * `gross`: große Karte „Mit Code beitreten“ neben „Gruppe gründen“ (oben auf /gruppen ohne Gruppe)
 */
export function CodeEinloesen({ code = "", id = "code-einloesen", titel = "Code einlösen", gross = false }: { code?: string; id?: string; titel?: string; gross?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppeBeitretenAktion, null);
  const feld = (
    <input
      className="eingabe mono"
      name="code"
      defaultValue={code}
      placeholder="ABCD-EFGH"
      aria-label="Code"
      autoComplete="off"
      autoCapitalize="characters"
      maxLength={30}
      style={gross ? { textTransform: "uppercase" } : { maxWidth: 220, textTransform: "uppercase" }}
      required
    />
  );
  const knopf = (
    <button className="knopf" type="submit" disabled={laeuft}>
      {laeuft ? "Einen Moment …" : "Beitreten"}
    </button>
  );
  if (gross)
    return (
      <form className="panel stapel start-karte" action={aktion} id={id} data-test="mit-code-beitreten">
        <span className="ikon-kachel" aria-hidden>
          <Ikon name="einladungen" />
        </span>
        <h2>Mit Code beitreten</h2>
        <p className="leise">Code von deiner Gruppe oder Lehrkraft? Dann bist du gleich drin – auch in deiner Klasse.</p>
        {feld}
        {knopf}
        <Meldung ergebnis={ergebnis} />
      </form>
    );
  return (
    <form className="panel stapel" action={aktion} id={id} style={{ gap: 10 }}>
      <h2>{titel}</h2>
      <p className="leise klein">Den Code bekommst du von der Gruppe oder deiner Lehrkraft (z. B. ABCD-EFGH).</p>
      <div className="reihe">
        {feld}
        {knopf}
      </div>
      <Meldung ergebnis={ergebnis} />
    </form>
  );
}

/** Code und Link der Gruppe zum Weitergeben (mit QR-Code) */
export function Einladen({ klasseId, code, link, qr, neuErlaubt }: { klasseId: number; code: string; link: string; qr: string; neuErlaubt: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [kopiert, setKopiert] = useState(false);
  return (
    <section className="panel stapel" id="einladen" style={{ gap: 10 }}>
      <h2>Einladen</h2>
      <div className="reihe" style={{ alignItems: "flex-start", gap: 16 }}>
        <div className="einladen-qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="stapel" style={{ gap: 6, minWidth: 0 }}>
          <span className="leise klein">Code</span>
          <b className="mono code-gross" style={{ userSelect: "all" }} data-test="gruppen-code">
            {code}
          </b>
          <span className="leise klein">Link</span>
          <input className="eingabe mono klein" readOnly value={link} aria-label="Link zum Beitreten" onFocus={(e) => e.target.select()} />
          <div className="reihe">
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                navigator.clipboard?.writeText(link).then(
                  () => setKopiert(true),
                  () => setKopiert(false),
                );
              }}
            >
              {kopiert ? "✓ Kopiert" : "Link kopieren"}
            </button>
            {neuErlaubt && (
              <button
                type="button"
                className="knopf geist klein"
                disabled={laeuft}
                onClick={() =>
                  ausfuehren(
                    () => gruppenCodeNeuAktion(klasseId),
                    "Neuen Code erzeugen? Der alte Code und der alte Link gelten dann nicht mehr (wer schon drin ist, bleibt drin).",
                  )
                }
              >
                Neuer Code
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="leise klein">Wer den Link öffnet oder den Code unter „Code einlösen“ eintippt, ist sofort in der Gruppe.</p>
      <Meldung ergebnis={ergebnis} />
    </section>
  );
}

/** Knöpfe pro Mitglied (nur für den Gruppen-Admin) */
export function MitgliedKnoepfe({ klasseId, userId, name, istAdmin }: { klasseId: number; userId: string; name: string; istAdmin: boolean }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => gruppenAdminAktion(klasseId, userId, !istAdmin))}>
        {istAdmin ? "Kein Admin mehr" : "Zum Admin machen"}
      </button>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => ausfuehren(() => mitgliedEntfernenAktion(klasseId, userId), `${name} aus der Gruppe nehmen?`)}
      >
        Entfernen
      </button>
      <Meldung ergebnis={ergebnis} />
    </span>
  );
}

export function Verlassen({ klasseId, name }: { klasseId: number; name: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist klein"
        style={{ justifySelf: "start" }}
        disabled={laeuft}
        onClick={() => ausfuehren(() => gruppeVerlassenAktion(klasseId), `Die Gruppe „${name}“ verlassen? Zurück geht es nur mit dem Code.`)}
      >
        Gruppe verlassen
      </button>
      <Meldung ergebnis={ergebnis} />
    </div>
  );
}

/** Gruppe bearbeiten: Name/Schuljahr, Rechte der Mitglieder, Verknüpfung mit einer Klasse, Löschen (mit Bestätigung) */
export function GruppeBearbeiten({
  klasseId,
  name,
  schuljahr,
  rechte,
  verknuepftId,
  klassen,
  mitgliederVerwalten,
  verknuepfen,
  loeschen,
}: {
  klasseId: number;
  name: string;
  schuljahr: string;
  rechte: { einladen: "alle" | "admins"; pruefungen: "alle" | "admins" };
  verknuepftId: number | null;
  klassen: { id: number; name: string; schuljahr: string }[];
  mitgliederVerwalten: boolean;
  verknuepfen: boolean;
  loeschen: boolean;
}) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const [n, setN] = useState(name);
  const [sj, setSj] = useState(schuljahr);
  const [r, setR] = useState(rechte);
  const [v, setV] = useState(verknuepftId ? String(verknuepftId) : "");
  const [loeschenOffen, setLoeschenOffen] = useState(false);
  const [bestaetigung, setBestaetigung] = useState("");
  return (
    <section className="panel stapel" id="bearbeiten" style={{ gap: 14 }}>
      <h2>Gruppe bearbeiten</h2>
      <form
        className="reihe"
        onSubmit={(e) => {
          e.preventDefault();
          ausfuehren(() => gruppeUmbenennenAktion(klasseId, n, sj));
        }}
      >
        <input
          className="eingabe"
          value={n}
          onChange={(e) => setN(e.target.value)}
          aria-label="Name"
          minLength={2}
          maxLength={60}
          required
          style={{ maxWidth: 260 }}
        />
        <input
          className="eingabe"
          value={sj}
          onChange={(e) => setSj(e.target.value)}
          aria-label="Schuljahr"
          placeholder="2026/27"
          maxLength={20}
          style={{ maxWidth: 120 }}
        />
        <button className="knopf klein" type="submit" disabled={laeuft}>
          Umbenennen
        </button>
      </form>
      {mitgliederVerwalten && (
        <div className="stapel" style={{ gap: 6 }}>
          <b className="klein">Was alle Mitglieder dürfen</b>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" checked={r.einladen === "alle"} onChange={(e) => setR({ ...r, einladen: e.target.checked ? "alle" : "admins" })} />
            andere einladen (Code und Link sehen)
          </label>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" checked={r.pruefungen === "alle"} onChange={(e) => setR({ ...r, pruefungen: e.target.checked ? "alle" : "admins" })} />
            Prüfungen und Termine eintragen
          </label>
          <button
            type="button"
            className="knopf geist klein"
            style={{ justifySelf: "start" }}
            disabled={laeuft}
            onClick={() => ausfuehren(() => gruppenRechteAktion(klasseId, r.einladen, r.pruefungen))}
          >
            Rechte speichern
          </button>
        </div>
      )}
      {verknuepfen && (
        <div className="stapel" style={{ gap: 6 }}>
          <label className="klein" htmlFor="gruppe-verknuepfen" style={{ fontWeight: 700 }}>
            Mit einer Klasse verknüpfen
          </label>
          {klassen.length === 0 && !verknuepftId ? (
            <p className="leise klein">Du bist in keiner offiziellen Klasse. Tritt zuerst mit dem Klassen-Code deiner Lehrkraft bei.</p>
          ) : (
            <div className="reihe">
              <Auswahl className="eingabe" id="gruppe-verknuepfen" value={v} onChange={(e) => setV(e.target.value)}>
                <option value="">nicht verknüpft</option>
                {klassen.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                    {k.schuljahr ? ` (${k.schuljahr})` : ""}
                  </option>
                ))}
              </Auswahl>
              <button
                type="button"
                className="knopf geist klein"
                disabled={laeuft}
                onClick={() => ausfuehren(() => gruppeVerknuepfenAktion(klasseId, v ? Number(v) : null))}
              >
                Verknüpfung speichern
              </button>
            </div>
          )}
          <span className="hilfe">Die Prüfungen der Klasse erscheinen dann auch hier. Alles, was in der Gruppe liegt, bleibt in der Gruppe.</span>
        </div>
      )}
      <Meldung ergebnis={ergebnis} />
      {loeschen && (
        <div className="stapel" style={{ gap: 6 }}>
          {!loeschenOffen ? (
            <button type="button" className="knopf warn klein" style={{ justifySelf: "start" }} onClick={() => setLoeschenOffen(true)}>
              Gruppe löschen …
            </button>
          ) : (
            <form
              className="stapel meldung fehler"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                ausfuehren(() => gruppeLoeschenAktion(klasseId, bestaetigung));
              }}
            >
              <span>
                Wirklich löschen? Mitglieder, Prüfungen, Wünsche, Fragen und der Lernstoff der Gruppe sind danach weg (geteilte Dateien bleiben bei der Person, die sie
                hochgeladen hat). Zum Bestätigen den Namen <b>{name}</b> eintippen:
              </span>
              <input
                className="eingabe"
                value={bestaetigung}
                onChange={(e) => setBestaetigung(e.target.value)}
                aria-label="Name zur Bestätigung"
                style={{ maxWidth: 260 }}
              />
              <div className="reihe">
                <button className="knopf warn klein" type="submit" disabled={laeuft || bestaetigung.trim() !== name}>
                  Endgültig löschen
                </button>
                <button type="button" className="knopf geist klein" onClick={() => setLoeschenOffen(false)}>
                  Abbrechen
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}

const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"];

/** Prüfung oder Termin für die Gruppe eintragen */
export function PruefungEintragen({ klasseId, faecher, themen, beta = true }: { klasseId: number; faecher: { slug: string; name: string }[]; themen?: ThemaZurWahl[]; beta?: boolean }) {
  const [ergebnis, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(gruppenPruefungAktion.bind(null, klasseId), null);
  // Prüfungskalender (Schalter): Themen des gewählten Fachs zum Ankreuzen
  const [fach, setFach] = useState("");
  // Links auf #pruefung-eintragen (Leerzustand, „Erste Schritte“) klappen das Formular auf
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const auf = () => {
      if (location.hash === "#pruefung-eintragen" && ref.current) ref.current.open = true;
    };
    const klick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a");
      if (a?.getAttribute("href")?.endsWith("#pruefung-eintragen") && ref.current) ref.current.open = true;
    };
    auf();
    window.addEventListener("hashchange", auf);
    document.addEventListener("click", klick);
    return () => {
      window.removeEventListener("hashchange", auf);
      document.removeEventListener("click", klick);
    };
  }, []);
  return (
    <details className="panel" id="pruefung-eintragen" ref={ref}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>+ Prüfung oder Termin eintragen</summary>
      <form action={aktion} className="stapel" style={{ gap: 10, marginTop: 12 }}>
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="gp-fach">Fach</label>
            <Auswahl className="eingabe" id="gp-fach" name="fach" defaultValue="" onChange={(e) => setFach(e.target.value)}>
              <option value="">Fach wählen …</option>
              {faecher.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.name}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="gp-art">Art</label>
            <Auswahl className="eingabe" id="gp-art" name="art" defaultValue="Test">
              {ARTEN.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Auswahl>
          </div>
          <div className="feld">
            <label htmlFor="gp-titel">Titel</label>
            <input className="eingabe" id="gp-titel" name="titel" maxLength={80} required placeholder="z. B. 2. Test" />
          </div>
          <div className="feld">
            <label htmlFor="gp-datum">Datum</label>
            <input className="eingabe" id="gp-datum" name="datum" type="date" required />
          </div>
          <div className="feld">
            <label htmlFor="gp-notiz">Notiz (optional)</label>
            <input className="eingabe" id="gp-notiz" name="notiz" maxLength={500} placeholder="z. B. Kapitel 3 und 4" />
          </div>
        </div>
        {themen && <PruefungThemenWahl themen={themen} fach={fach} beta={beta} />}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          Eintragen
        </button>
        <Meldung ergebnis={ergebnis} />
      </form>
    </details>
  );
}

export function PruefungLoeschen({ klasseId, pruefungId, titel }: { klasseId: number; pruefungId: number; titel: string }) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  return (
    <>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        aria-label={`${titel} löschen`}
        onClick={() => ausfuehren(() => gruppenPruefungLoeschenAktion(klasseId, pruefungId), `„${titel}“ löschen?`)}
      >
        Löschen
      </button>
      {ergebnis && !ergebnis.ok && <Meldung ergebnis={ergebnis} />}
    </>
  );
}
