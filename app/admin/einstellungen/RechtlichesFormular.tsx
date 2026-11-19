"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rechtlichesSpeichern } from "../aktionen";

type Werte = Record<
  | "art"
  | "name"
  | "adresse"
  | "email"
  | "telefon"
  | "beschreibung"
  | "vertretung"
  | "gegenstand"
  | "zvr"
  | "firmenbuch"
  | "firmenbuchgericht"
  | "uid"
  | "aufsicht"
  | "kammer"
  | "schulkennzahl"
  | "schulerhalter"
  | "blattlinie"
  | "dsb"
  | "hosting"
  | "kiRegion",
  string | null
>;
type Art = "privat" | "verein" | "unternehmen" | "schule";

const NAME_LABEL: Record<Art, string> = {
  privat: "Vor- und Nachname",
  verein: "Name des Vereins",
  unternehmen: "Firma (mit Rechtsform, z. B. „Muster GmbH“)",
  schule: "Name der Schule",
};
const VERTRETUNG: Record<Art, string | null> = {
  privat: null,
  verein: "Vertretungsbefugt (z. B. Obfrau/Obmann)",
  unternehmen: "Geschäftsführung (optional)",
  schule: "Schulleitung",
};

/** Felder, die nur bei bestimmten Betreibern im Formular stehen */
const NUR_BEI = {
  vertretung: ["verein", "unternehmen", "schule"],
  zvr: ["verein"],
  gegenstand: ["unternehmen"],
  firmenbuch: ["unternehmen"],
  firmenbuchgericht: ["unternehmen"],
  uid: ["unternehmen"],
  aufsicht: ["unternehmen"],
  kammer: ["unternehmen"],
  schulkennzahl: ["schule"],
  schulerhalter: ["schule"],
} as const satisfies Partial<Record<keyof Werte, readonly Art[]>>;

function Feld({ id, label, hilfe, ...rest }: { id: string; label: string; hilfe?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="feld">
      <label htmlFor={`r-${id}`}>{label}</label>
      <input className="eingabe" id={`r-${id}`} name={id} {...rest} />
      {hilfe && <span className="hilfe">{hilfe}</span>}
    </div>
  );
}

/** Admin: Angaben für Impressum und Datenschutzerklärung – je nach Betreiber (Privatperson, Verein, Unternehmen, Schule). */
export default function RechtlichesFormular({ werte, hostingVorschlag, blattlinieVorschlag }: { werte: Werte; hostingVorschlag: string; blattlinieVorschlag: string }) {
  // Kein <form action>: React würde die Felder nach dem Absenden leeren, auch bei einem Fehler.
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const [art, setArt] = useState<Art>((["privat", "verein", "unternehmen", "schule"] as const).find((a) => a === werte.art) ?? "privat");
  const w = (k: keyof Werte) => werte[k] ?? "";

  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => setErgebnis(await rechtlichesSpeichern(null, daten)));
      }}
    >
      <h2>Impressum &amp; Datenschutz</h2>
      <p className="leise" style={{ margin: 0 }}>
        Diese Angaben stehen öffentlich im <Link href="/impressum">Impressum</Link> und in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
        Verantwortlich ist, wer die Seite betreibt: du selbst, ein Verein, eine Firma – oder die Schule, wenn Prepped offiziell über die Schule läuft.
      </p>

      <div className="feld">
        <label htmlFor="r-art">Wer betreibt Prepped?</label>
        <Auswahl className="eingabe" id="r-art" name="art" value={art} onChange={(e) => setArt(e.target.value as Art)}>
          <option value="privat">Ich als Privatperson</option>
          <option value="verein">Ein Verein</option>
          <option value="unternehmen">Ein Unternehmen</option>
          <option value="schule">Die Schule</option>
        </Auswahl>
      </div>

      <div className="formular-raster">
        <Feld id="name" label={NAME_LABEL[art]} defaultValue={w("name")} maxLength={160} />
        <Feld id="email" label="E-Mail für Anfragen" type="email" defaultValue={w("email")} maxLength={200} />
      </div>
      <Feld
        id="adresse"
        label={art === "privat" ? "Anschrift" : "Sitz (Anschrift)"}
        defaultValue={w("adresse")}
        maxLength={300}
        placeholder="Straße Nr., PLZ Ort, Österreich"
        hilfe="Pflicht im Impressum: eine Anschrift, an der man dich erreicht – kein Postfach."
      />
      <div className="formular-raster">
        <Feld id="telefon" label="Telefon (optional)" type="tel" defaultValue={w("telefon")} maxLength={40} placeholder="+43 …" />
        <Feld id="beschreibung" label="Zusatz (optional)" defaultValue={w("beschreibung")} maxLength={300} placeholder="z. B. Schulprojekt der 8A" />
      </div>

      {VERTRETUNG[art] && <Feld id="vertretung" label={VERTRETUNG[art]!} defaultValue={w("vertretung")} maxLength={200} />}

      {art === "verein" && (
        <Feld id="zvr" label="ZVR-Zahl" defaultValue={w("zvr")} inputMode="numeric" maxLength={10} hilfe="Aus dem Vereinsregister (9 oder 10 Ziffern)." />
      )}

      {art === "unternehmen" && (
        <>
          <Feld id="gegenstand" label="Unternehmensgegenstand" defaultValue={w("gegenstand")} maxLength={300} placeholder="z. B. Entwicklung und Betrieb von Lernsoftware" />
          <div className="formular-raster">
            <Feld id="firmenbuch" label="Firmenbuchnummer (falls eingetragen)" defaultValue={w("firmenbuch")} maxLength={20} placeholder="FN 123456a" />
            <Feld id="firmenbuchgericht" label="Firmenbuchgericht" defaultValue={w("firmenbuchgericht")} maxLength={120} placeholder="z. B. Handelsgericht Wien" />
            <Feld id="uid" label="UID-Nummer (falls vorhanden)" defaultValue={w("uid")} maxLength={11} placeholder="ATU12345678" />
          </div>
          <div className="formular-raster">
            <Feld id="aufsicht" label="Aufsichtsbehörde (falls Gewerbe)" defaultValue={w("aufsicht")} maxLength={200} placeholder="z. B. Magistratisches Bezirksamt" />
            <Feld id="kammer" label="Kammer (falls Mitglied)" defaultValue={w("kammer")} maxLength={200} placeholder="z. B. Wirtschaftskammer Wien" />
          </div>
        </>
      )}

      {art === "schule" && (
        <div className="formular-raster">
          <Feld id="schulkennzahl" label="Schulkennzahl (optional)" defaultValue={w("schulkennzahl")} inputMode="numeric" maxLength={6} />
          <Feld id="schulerhalter" label="Schulerhalter" defaultValue={w("schulerhalter")} maxLength={200} placeholder="z. B. Republik Österreich (Bund)" />
        </div>
      )}

      {/* gerade ausgeblendete Felder behalten ihren Wert (Art kurz umgestellt → nichts geht verloren) */}
      {(Object.keys(NUR_BEI) as (keyof typeof NUR_BEI)[])
        .filter((f) => !(NUR_BEI[f] as readonly Art[]).includes(art))
        .map((f) => (
          <input key={f} type="hidden" name={f} value={w(f)} />
        ))}

      <div className="feld">
        <label htmlFor="r-blattlinie">Grundlegende Richtung (Blattlinie)</label>
        <textarea className="eingabe" id="r-blattlinie" name="blattlinie" rows={2} defaultValue={w("blattlinie")} maxLength={600} placeholder={blattlinieVorschlag} />
        <span className="hilfe">Was die Seite will (§ 25 Mediengesetz). Leer lassen = der Text im Feld.</span>
      </div>

      <Feld
        id="dsb"
        label="Datenschutzbeauftragte:r (falls bestellt)"
        defaultValue={w("dsb")}
        maxLength={300}
        placeholder={art === "schule" ? "z. B. Datenschutzbeauftragte:r der Bildungsdirektion, E-Mail" : "Name und E-Mail"}
        hilfe={art === "schule" ? "Schulen haben eine:n – meist bei der Bildungsdirektion." : "Für Privatpersonen und kleine Vereine meist nicht nötig."}
      />

      <Feld id="hosting" label="Server (Hosting)" defaultValue={w("hosting") || hostingVorschlag} maxLength={300} hilfe="Wo die Seite läuft. Vorschlag: Oracle Cloud, Frankfurt." />
      <div className="feld">
        <label htmlFor="r-ki">KI-Tutor läuft über</label>
        <Auswahl className="eingabe" id="r-ki" name="kiRegion" defaultValue={werte.kiRegion === "eu" ? "eu" : ""}>
          <option value="">Anthropic direkt (USA) – Tutor fragt vorher um Einwilligung</option>
          <option value="eu">Claude über einen EU-Anbieter (z. B. AWS Bedrock Frankfurt)</option>
        </Auswahl>
        <span className="hilfe">Nur auf „EU“ stellen, wenn der Tutor technisch wirklich über einen EU-Anbieter läuft.</span>
      </div>

      <p className="leise klein" style={{ margin: 0 }}>
        Die Texte sind nach österreichischem Recht (E-Commerce-Gesetz, Mediengesetz, DSGVO, DSG, TKG 2021) aufgebaut, ersetzen aber keine
        Rechtsberatung. Läuft Prepped über die Schule, stimm die Angaben mit der Schulleitung bzw. der Bildungsdirektion ab.
      </p>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`}>{ergebnis.text}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}
