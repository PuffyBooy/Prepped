"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rechtlichesSpeichern } from "../aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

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
/**
 * kiEuMoeglich (lib/rechtliches.ts KI_EU_WEG): „KI über einen EU-Anbieter“ ist nur wählbar, wenn der Code wirklich einen
 * EU-Weg hat. Heute nicht – dann ist die Option gesperrt und die Datenschutzerklärung sagt immer „USA“.
 */
export default function RechtlichesFormular({
  werte,
  hostingVorschlag,
  blattlinieVorschlag,
  kiEuMoeglich = false,
}: {
  werte: Werte;
  hostingVorschlag: string;
  blattlinieVorschlag: string;
  kiEuMoeglich?: boolean;
}) {
  // Kein <form action>: React würde die Felder nach dem Absenden leeren, auch bei einem Fehler.
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  // Pflicht-2FA (lib/grosse-aktion.ts): erst bestätigen, dann speichern
  const bestaetigt = useGrosseAktion();
  const [art, setArt] = useState<Art>((["privat", "verein", "unternehmen", "schule"] as const).find((a) => a === werte.art) ?? "privat");
  const w = (k: keyof Werte) => werte[k] ?? "";
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const NAME_LABEL: Record<Art, string> = t.nameLabel;
  const VERTRETUNG: Record<Art, string | null> = t.vertretung;

  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => {
          const r = await bestaetigt(() => rechtlichesSpeichern(null, daten));
          if (r) setErgebnis(r);
        });
      }}
    >
      <h2>{t.rTitel}</h2>
      <p className="leise" style={{ margin: 0 }}>
        {t.rHilfe1} <Link href="/impressum">{t.rImpressum}</Link> {t.rHilfe2} <Link href="/datenschutz">{t.rDatenschutz}</Link>
        {t.rHilfe3}
      </p>

      <div className="feld">
        <label htmlFor="r-art">{t.rWer}</label>
        <Auswahl className="eingabe" id="r-art" name="art" value={art} onChange={(e) => setArt(e.target.value as Art)}>
          <option value="privat">{t.rPrivat}</option>
          <option value="verein">{t.rVerein}</option>
          <option value="unternehmen">{t.rUnternehmen}</option>
          <option value="schule">{t.rSchule}</option>
        </Auswahl>
      </div>

      <div className="formular-raster">
        <Feld id="name" label={NAME_LABEL[art]} defaultValue={w("name")} maxLength={160} />
        <Feld id="email" label={t.rEmail} type="email" defaultValue={w("email")} maxLength={200} />
      </div>
      <Feld
        id="adresse"
        label={art === "privat" ? t.rAnschrift : t.rSitz}
        defaultValue={w("adresse")}
        maxLength={300}
        placeholder={t.rAdressePlatz}
        hilfe={t.rAdresseHilfe}
      />
      <div className="formular-raster">
        <Feld id="telefon" label={t.rTelefon} type="tel" defaultValue={w("telefon")} maxLength={40} placeholder="+43 …" />
        <Feld id="beschreibung" label={t.rZusatz} defaultValue={w("beschreibung")} maxLength={300} placeholder={t.rZusatzPlatz} />
      </div>

      {VERTRETUNG[art] && <Feld id="vertretung" label={VERTRETUNG[art]!} defaultValue={w("vertretung")} maxLength={200} />}

      {art === "verein" && (
        <Feld id="zvr" label={t.rZvr} defaultValue={w("zvr")} inputMode="numeric" maxLength={10} hilfe={t.rZvrHilfe} />
      )}

      {art === "unternehmen" && (
        <>
          <Feld id="gegenstand" label={t.rGegenstand} defaultValue={w("gegenstand")} maxLength={300} placeholder={t.rGegenstandPlatz} />
          <div className="formular-raster">
            <Feld id="firmenbuch" label={t.rFirmenbuch} defaultValue={w("firmenbuch")} maxLength={20} placeholder="FN 123456a" />
            <Feld id="firmenbuchgericht" label={t.rFirmenbuchgericht} defaultValue={w("firmenbuchgericht")} maxLength={120} placeholder={t.rFirmenbuchgerichtPlatz} />
            <Feld id="uid" label={t.rUid} defaultValue={w("uid")} maxLength={11} placeholder="ATU12345678" />
          </div>
          <div className="formular-raster">
            <Feld id="aufsicht" label={t.rAufsicht} defaultValue={w("aufsicht")} maxLength={200} placeholder={t.rAufsichtPlatz} />
            <Feld id="kammer" label={t.rKammer} defaultValue={w("kammer")} maxLength={200} placeholder={t.rKammerPlatz} />
          </div>
        </>
      )}

      {art === "schule" && (
        <div className="formular-raster">
          <Feld id="schulkennzahl" label={t.rSchulkennzahl} defaultValue={w("schulkennzahl")} inputMode="numeric" maxLength={6} />
          <Feld id="schulerhalter" label={t.rSchulerhalter} defaultValue={w("schulerhalter")} maxLength={200} placeholder={t.rSchulerhalterPlatz} />
        </div>
      )}

      {/* gerade ausgeblendete Felder behalten ihren Wert (Art kurz umgestellt → nichts geht verloren) */}
      {(Object.keys(NUR_BEI) as (keyof typeof NUR_BEI)[])
        .filter((f) => !(NUR_BEI[f] as readonly Art[]).includes(art))
        .map((f) => (
          <input key={f} type="hidden" name={f} value={w(f)} />
        ))}

      <div className="feld">
        <label htmlFor="r-blattlinie">{t.rBlattlinie}</label>
        <textarea className="eingabe" id="r-blattlinie" name="blattlinie" rows={2} defaultValue={w("blattlinie")} maxLength={600} placeholder={blattlinieVorschlag} />
        <span className="hilfe">{t.rBlattlinieHilfe}</span>
      </div>

      <Feld
        id="dsb"
        label={t.rDsb}
        defaultValue={w("dsb")}
        maxLength={300}
        placeholder={art === "schule" ? t.rDsbPlatzSchule : t.rDsbPlatz}
        hilfe={art === "schule" ? t.rDsbHilfeSchule : t.rDsbHilfe}
      />

      <Feld id="hosting" label={t.rHosting} defaultValue={w("hosting") || hostingVorschlag} maxLength={300} hilfe={t.rHostingHilfe} />
      <div className="feld">
        <label htmlFor="r-ki">{t.rKi}</label>
        <Auswahl className="eingabe" id="r-ki" name="kiRegion" defaultValue={kiEuMoeglich && werte.kiRegion === "eu" ? "eu" : ""}>
          <option value="">{t.rKiDirekt}</option>
          <option value="eu" disabled={!kiEuMoeglich}>
            {kiEuMoeglich ? t.rKiEu : `${t.rKiEu} – ${t.rKiEuNochNicht}`}
          </option>
        </Auswahl>
        <span className="hilfe">{kiEuMoeglich ? t.rKiHilfe : t.rKiHilfeNurUsa}</span>
      </div>

      <p className="leise klein" style={{ margin: 0 }}>
        {t.rRecht}
      </p>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"}`}>{m(ergebnis.text)}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
    </form>
  );
}
