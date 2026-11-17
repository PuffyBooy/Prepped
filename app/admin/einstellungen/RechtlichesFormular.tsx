"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rechtlichesSpeichern } from "../aktionen";

type Werte = { name: string | null; adresse: string | null; email: string | null; beschreibung: string | null; hosting: string | null; kiRegion: string | null };

/** Admin: Angaben für Impressum und Datenschutzerklärung direkt auf der Website eintragen. */
export default function RechtlichesFormular({ werte, hostingVorschlag }: { werte: Werte; hostingVorschlag: string }) {
  // Kein <form action>: React würde die Felder nach dem Absenden leeren, auch bei einem Fehler.
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => setErgebnis(await rechtlichesSpeichern(null, daten)));
      }}
    >
      <h2>Impressum &amp; Datenschutz</h2>
      <p className="leise">
        Diese Angaben stehen öffentlich im <Link href="/impressum">Impressum</Link> und in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
        Verantwortlich ist, wer die Seite betreibt: du selbst, oder die Schule, wenn sie offiziell über die Schule läuft.
      </p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="r-name">Name (Person oder Schule)</label>
          <input className="eingabe" id="r-name" name="name" defaultValue={werte.name ?? ""} maxLength={160} />
        </div>
        <div className="feld">
          <label htmlFor="r-email">E-Mail für Anfragen</label>
          <input className="eingabe" id="r-email" name="email" type="email" defaultValue={werte.email ?? ""} maxLength={200} />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="r-adresse">Adresse</label>
        <input className="eingabe" id="r-adresse" name="adresse" defaultValue={werte.adresse ?? ""} maxLength={300} placeholder="Straße Nr., PLZ Ort, Österreich" />
        <span className="hilfe">Pflicht im Impressum: eine Anschrift, an der man dich erreicht (kein Postfach).</span>
      </div>
      <div className="feld">
        <label htmlFor="r-beschreibung">Zusatz (optional)</label>
        <input
          className="eingabe"
          id="r-beschreibung"
          name="beschreibung"
          defaultValue={werte.beschreibung ?? ""}
          maxLength={300}
          placeholder="z. B. Schulprojekt der 8A am BG Musterstadt"
        />
      </div>
      <div className="feld">
        <label htmlFor="r-hosting">Server (Hosting)</label>
        <input className="eingabe" id="r-hosting" name="hosting" defaultValue={werte.hosting ?? hostingVorschlag} maxLength={300} />
        <span className="hilfe">Wo die Seite läuft. Vorschlag: Oracle Cloud, Frankfurt.</span>
      </div>
      <div className="feld">
        <label htmlFor="r-ki">KI-Tutor läuft über</label>
        <Auswahl className="eingabe" id="r-ki" name="kiRegion" defaultValue={werte.kiRegion === "eu" ? "eu" : ""}>
          <option value="">Anthropic direkt (USA) – Tutor fragt vorher um Einwilligung</option>
          <option value="eu">Claude über einen EU-Anbieter (z. B. AWS Bedrock Frankfurt)</option>
        </Auswahl>
        <span className="hilfe">Nur auf „EU“ stellen, wenn der Tutor technisch wirklich über einen EU-Anbieter läuft.</span>
      </div>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`}>{ergebnis.text}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}
