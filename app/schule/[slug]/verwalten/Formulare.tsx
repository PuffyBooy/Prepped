"use client";
import Auswahl from "@/components/Auswahl";
import { useState, useTransition } from "react";
import { kontrast, schulAkzent } from "@/lib/stile";
import {
  aussehenSpeichern,
  bestaetigungAendern,
  codeErzeugen,
  codeLoeschen,
  domainsSpeichern,
  einstellungenSpeichern,
  logoHochladen,
  logoLoeschen,
  mitgliedEntfernen,
  rolleAendern,
  type EinstellungenEingabe,
  type Ergebnis,
} from "./aktionen";

const ROLLEN: Record<string, string> = { schueler: "Schüler:in", lehrkraft: "Lehrkraft", schul_admin: "Schul-Admin", botschafter: "Botschafter:in" };
const BESTAETIGT: Record<string, string> = { mail_domain: "Mail-Domain", code: "Schul-Code", lehrkraft: "Lehrkraft", admin: "Schul-Admin" };
const STANDARD_FARBE = "#1d4ed8";

function Meldung({ e }: { e: Ergebnis | null }) {
  if (!e) return null;
  return (
    <p className={`meldung klein ${e.ok ? "ok" : "fehler"}`} role="status" style={{ margin: 0 }}>
      {e.text}
    </p>
  );
}

/** führt eine Server-Funktion aus und merkt sich die Antwort (Fehler werden als Meldung gezeigt) */
function useAktion() {
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      try {
        setErgebnis(await f());
      } catch (err) {
        setErgebnis({ ok: false, text: err instanceof Error ? err.message : "Das hat nicht geklappt." });
      }
    });
  return { ergebnis, laeuft, los };
}

/* ---------- Aussehen ---------- */

function Vorschau({ farbe }: { farbe: string }) {
  const modi = [
    { name: "Hell", dunkel: false, flaeche: "#ffffff", schrift: "#111111" },
    { name: "Dunkel", dunkel: true, flaeche: "#1a1b17", schrift: "#f2f2ec" },
  ];
  return (
    <div className="schul-vorschau" aria-label="Vorschau der Akzentfarbe">
      {modi.map((m) => {
        const stil = schulAkzent(farbe, m.dunkel) as Record<string, string>;
        const f = stil["--schule"];
        if (!f) return null;
        const angepasst = f.toLowerCase() !== farbe.toLowerCase();
        return (
          <div key={m.name} style={{ ...stil, background: m.flaeche, color: m.schrift }}>
            <b className="klein">{m.name}</b>
            <span className="probe-knopf" style={{ background: "var(--schule)", color: "var(--schule-text)" }}>
              Knopf
            </span>
            <span className="probe-link" style={{ color: "var(--schule)" }}>
              Ein Link in der Schulfarbe
            </span>
            <span style={{ background: "var(--schule-soft)", borderRadius: 8, padding: "4px 8px", fontSize: 13 }}>Hinterlegter Hinweis</span>
            <small className="mono" data-vorschau={m.dunkel ? "dunkel" : "hell"} data-farbe={f}>
              {f} · Kontrast {kontrast(f, m.flaeche).toFixed(1).replace(".", ",")} : 1
              {angepasst ? " – für die Lesbarkeit angepasst" : ""}
            </small>
          </div>
        );
      })}
    </div>
  );
}

export function AussehenFormular({ schuleId, name, farbe, logo }: { schuleId: number; name: string; farbe: string | null; logo: string | null }) {
  const [n, setN] = useState(name);
  const [f, setF] = useState(farbe ?? "");
  const gueltig = /^#[0-9a-f]{6}$/i.test(f.trim());
  const speichern = useAktion();
  const bild = useAktion();
  return (
    <div className="stapel">
      <form
        className="stapel"
        onSubmit={(e) => {
          e.preventDefault();
          speichern.los(() => aussehenSpeichern(schuleId, n, f.trim() ? f.trim() : null));
        }}
      >
        <div className="feld">
          <label htmlFor="s-name">Name der Schule</label>
          <input className="eingabe" id="s-name" value={n} onChange={(e) => setN(e.target.value)} maxLength={200} required minLength={3} />
        </div>
        <div className="feld">
          <label htmlFor="s-farbe">Akzentfarbe</label>
          <div className="schul-farbe">
            <input type="color" aria-label="Farbe wählen" value={gueltig ? f.trim().toLowerCase() : STANDARD_FARBE} onChange={(e) => setF(e.target.value)} />
            <input className="eingabe mono" id="s-farbe" name="farbe" style={{ maxWidth: 130 }} value={f} placeholder="#rrggbb" onChange={(e) => setF(e.target.value)} maxLength={7} />
            {f && (
              <button type="button" className="knopf geist klein" onClick={() => setF("")}>
                Zurücksetzen
              </button>
            )}
          </div>
          <span className="hilfe">
            {f ? (gueltig ? "Zu helle oder zu dunkle Farben passt Prepped an, damit Text darauf gut lesbar bleibt (mindestens 4,5 : 1)." : "Bitte als #rrggbb angeben.") : "Keine eigene Farbe – es gilt das normale Prepped-Aussehen."}
          </span>
        </div>
        {gueltig && <Vorschau farbe={f.trim().toLowerCase()} />}
        <div className="reihe">
          <button className="knopf" disabled={speichern.laeuft || (Boolean(f) && !gueltig)}>
            {speichern.laeuft ? "Speichert …" : "Speichern"}
          </button>
          <Meldung e={speichern.ergebnis} />
        </div>
      </form>

      <form
        className="stapel"
        onSubmit={(e) => {
          e.preventDefault();
          const daten = new FormData(e.currentTarget);
          bild.los(() => logoHochladen(daten));
        }}
      >
        <input type="hidden" name="schuleId" value={schuleId} />
        <div className="feld">
          <label htmlFor="s-logo">Logo</label>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element -- geprüftes Logo aus /api/schulen/<id>/logo
            <img src={logo} alt="Aktuelles Logo" style={{ maxHeight: 56, maxWidth: 200, width: "auto", objectFit: "contain" }} />
          )}
          <input id="s-logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required />
          <span className="hilfe">PNG, JPEG oder WebP, höchstens 512 KB. Am besten quer oder quadratisch mit durchsichtigem Hintergrund. Kein SVG.</span>
        </div>
        <div className="reihe">
          <button className="knopf geist" disabled={bild.laeuft}>
            {bild.laeuft ? "Lädt hoch …" : "Logo hochladen"}
          </button>
          {logo && (
            <button type="button" className="knopf warn klein" disabled={bild.laeuft} onClick={() => bild.los(() => logoLoeschen(schuleId))}>
              Logo entfernen
            </button>
          )}
          <Meldung e={bild.ergebnis} />
        </div>
      </form>
    </div>
  );
}

/* ---------- Personen ---------- */

type Person = { id: string; name: string; benutzername: string; nummer: number; email: string | null; rolle: string; bestaetigtDurch: string | null };

function PersonZeile({ schuleId, p, ich }: { schuleId: number; p: Person; ich: boolean }) {
  const a = useAktion();
  return (
    <tr data-person={p.benutzername}>
      <td>
        <b>{p.name}</b>
        {ich && <span className="leise klein"> (du)</span>}
        <br />
        <span className="mono leise klein">
          {p.benutzername} · #{p.nummer}
        </span>
      </td>
      <td>
        <Auswahl
          className="eingabe klein"
          aria-label={`Rolle von ${p.name}`}
          value={p.rolle}
          disabled={a.laeuft}
          onChange={(e) => {
            const r = e.target.value;
            a.los(() => rolleAendern(schuleId, p.id, r));
          }}
        >
          {Object.entries(ROLLEN).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Auswahl>
      </td>
      <td>
        {p.bestaetigtDurch ? (
          <span className="abzeichen gruen" title="bestätigt">
            ✓ {BESTAETIGT[p.bestaetigtDurch] ?? p.bestaetigtDurch}
          </span>
        ) : (
          <span className="abzeichen grau">unbestätigt</span>
        )}
      </td>
      <td>
        <div className="reihe" style={{ gap: 6 }}>
          <button type="button" className="knopf geist klein" disabled={a.laeuft} onClick={() => a.los(() => bestaetigungAendern(schuleId, p.id, !p.bestaetigtDurch))}>
            {p.bestaetigtDurch ? "Bestätigung weg" : "Bestätigen"}
          </button>
          <button
            type="button"
            className="knopf warn klein"
            disabled={a.laeuft}
            onClick={() => {
              if (confirm(`${p.name} aus der Schule entfernen? Das Konto bleibt bestehen.`)) a.los(() => mitgliedEntfernen(schuleId, p.id));
            }}
          >
            Entfernen
          </button>
        </div>
        <Meldung e={a.ergebnis && !a.ergebnis.ok ? a.ergebnis : null} />
      </td>
    </tr>
  );
}

export function PersonenListe({ schuleId, ichId, personen }: { schuleId: number; ichId: string; personen: Person[] }) {
  const [suche, setSuche] = useState("");
  const q = suche.trim().toLowerCase();
  const liste = q ? personen.filter((p) => `${p.name} ${p.benutzername} ${p.email ?? ""} ${p.nummer}`.toLowerCase().includes(q)) : personen;
  if (!personen.length) return <p className="leise">Noch niemand an dieser Schule.</p>;
  return (
    <div className="stapel">
      {personen.length > 8 && <input className="eingabe" type="search" placeholder="Name, Benutzername oder Nummer" value={suche} onChange={(e) => setSuche(e.target.value)} aria-label="Personen suchen" />}
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Rolle</th>
              <th>Bestätigt</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {liste.map((p) => (
              <PersonZeile key={p.id} schuleId={schuleId} p={p} ich={p.id === ichId} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Bestätigung ---------- */

export function BestaetigungFormular({ schuleId, domains, code, codeDa }: { schuleId: number; domains: string[]; code: string | null; codeDa: boolean }) {
  const [text, setText] = useState(domains.join(", "));
  const d = useAktion();
  const c = useAktion();
  return (
    <div className="stapel">
      <form
        className="stapel"
        onSubmit={(e) => {
          e.preventDefault();
          d.los(() => domainsSpeichern(schuleId, text));
        }}
      >
        <div className="feld">
          <label htmlFor="s-domains">Mail-Domains der Schule</label>
          <input className="eingabe mono" id="s-domains" value={text} onChange={(e) => setText(e.target.value)} placeholder="schule.at, schueler.schule.at" maxLength={2000} />
          <span className="hilfe">Mehrere mit Komma trennen (höchstens 10). Subdomains zählen mit.</span>
        </div>
        <div className="reihe">
          <button className="knopf geist" disabled={d.laeuft}>
            Domains speichern
          </button>
          <Meldung e={d.ergebnis} />
        </div>
      </form>
      <div className="feld">
        <span style={{ fontWeight: 700 }}>Schul-Code</span>
        {codeDa ? (
          <p className="reihe" style={{ margin: 0 }}>
            <code className="mono" id="schul-code" style={{ fontSize: 18 }}>
              {code ?? "••••••••"}
            </code>
          </p>
        ) : (
          <p className="leise klein" style={{ margin: 0 }}>
            Noch kein Schul-Code.
          </p>
        )}
        <span className="hilfe">Den Code bekommen Lehrkräfte und Schüler von der Schule (z. B. im Elternbrief). Ein neuer Code macht den alten ungültig.</span>
        <div className="reihe">
          <button type="button" className="knopf geist klein" disabled={c.laeuft} onClick={() => c.los(() => codeErzeugen(schuleId))}>
            {codeDa ? "Neuen Code erzeugen" : "Code erzeugen"}
          </button>
          {codeDa && (
            <button type="button" className="knopf warn klein" disabled={c.laeuft} onClick={() => c.los(() => codeLoeschen(schuleId))}>
              Code löschen
            </button>
          )}
          <Meldung e={c.ergebnis} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Einstellungen ---------- */

const zahlOderNull = (v: FormDataEntryValue | null): number | null => {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

export function EinstellungenFormular({ schuleId, offiziell, werte }: { schuleId: number; offiziell: boolean; werte: EinstellungenEingabe }) {
  const a = useAktion();
  return (
    <form
      className="stapel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const eingabe: EinstellungenEingabe = {
          ki: f.get("ki") === "an",
          uploadMaxMb: zahlOderNull(f.get("uploadMaxMb")),
          mitschriften: zahlOderNull(f.get("mitschriften")),
          abgaben: zahlOderNull(f.get("abgaben")),
          tutorChats: zahlOderNull(f.get("tutorChats")),
          avv: f.get("avv") === "an",
          verantwortlich: String(f.get("verantwortlich") ?? ""),
        };
        a.los(() => einstellungenSpeichern(schuleId, eingabe));
      }}
    >
      <label className="haken">
        <input type="checkbox" name="ki" value="an" defaultChecked={werte.ki} /> KI (Tutor, KI-Seitenbau) für Personen dieser Schule an
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="s-upload">Größte Datei beim Hochladen (MB)</label>
          <input className="eingabe mono" id="s-upload" name="uploadMaxMb" type="number" min={1} max={2000} defaultValue={werte.uploadMaxMb ?? ""} placeholder="Vorgabe" />
        </div>
      </div>
      <fieldset className="stapel" style={{ border: 0, padding: 0, margin: 0, gap: 8 }}>
        <legend style={{ fontWeight: 700, marginBottom: 6 }}>Löschfristen (Monate)</legend>
        <div className="formular-raster">
          {(
            [
              ["mitschriften", "Mitschriften", werte.mitschriften],
              ["abgaben", "Abgaben", werte.abgaben],
              ["tutorChats", "Tutor-Chats", werte.tutorChats],
            ] as const
          ).map(([k, t, w]) => (
            <div className="feld" key={k}>
              <label htmlFor={`s-${k}`}>{t}</label>
              <input className="eingabe mono" id={`s-${k}`} name={k} type="number" min={1} max={120} defaultValue={w ?? ""} placeholder="Vorgabe" />
            </div>
          ))}
        </div>
      </fieldset>
      <label className="haken">
        <input type="checkbox" name="avv" value="an" defaultChecked={werte.avv} /> AVV-Modus: die Schule ist Verantwortliche, Prepped verarbeitet im Auftrag
      </label>
      {offiziell && (
        <div className="feld">
          <label htmlFor="s-verantwortlich">Verantwortliche (Datenschutz/Impressum der Schule)</label>
          <textarea className="eingabe" id="s-verantwortlich" name="verantwortlich" rows={3} maxLength={2000} defaultValue={werte.verantwortlich} />
        </div>
      )}
      {!offiziell && <input type="hidden" name="verantwortlich" value={werte.verantwortlich} />}
      <div className="reihe">
        <button className="knopf" disabled={a.laeuft}>
          {a.laeuft ? "Speichert …" : "Einstellungen speichern"}
        </button>
        <Meldung e={a.ergebnis} />
      </div>
    </form>
  );
}
