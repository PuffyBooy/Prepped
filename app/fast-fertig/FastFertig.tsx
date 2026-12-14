"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { benutzernameFrei, type NamePruefungLive } from "@/app/registrieren/aktionen";
import { fastFertig, type FastFertigStatus } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { nutzungEinmal, nutzungEreignis } from "@/lib/browser/nutzung";
import { TEXTE } from "./texte";

/**
 * Etappe 9 · „Fast fertig“ (Entwurf „Anmelden mit Apple und Google“): nach dem ersten Anmelden mit Google/Apple.
 * Zeigt app/layout.tsx statt der Seite, solange das Konto keinen Benutzernamen hat. Name kommt von Google, der Rest
 * von dir: Benutzername (live geprüft wie beim Registrieren), Alter, Hinweis zur Statistik.
 */
export default function FastFertig({
  vorname,
  nachname,
  email,
  schueler = true,
}: {
  vorname: string;
  nachname: string;
  email: string | null;
  /** Schüler:in (Rolle „mitglied“): „Bist du mindestens 14?“ ist Pflicht (fast alles ist KI); sonst ohne die Frage */
  schueler?: boolean;
}) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [status, absenden, laeuft] = useActionState<FastFertigStatus, FormData>(fastFertig, {});
  const [mind14, setMind14] = useState<"" | "ja" | "nein">("");
  const [name, setName] = useState("");
  const [pruefung, setPruefung] = useState<({ name: string } & NamePruefungLive) | null>(null);

  useEffect(() => {
    if (!status.ok) return;
    // Nutzungsmessung (nur mit Einwilligung, nicht unter 14): Konto über Google/Apple fertig – einmal je Konto
    if (mind14 !== "nein" && nutzungEinmal("registrierung_fertig")) nutzungEreignis("registrierung_fertig", { einladung: Boolean(status.eingeladen), rolle: "mitglied", weg: "sozial" });
    router.refresh();
  }, [status.ok, status.eingeladen, mind14, router]);

  async function pruefen(n: string) {
    const r = await benutzernameFrei(n, vorname, nachname).catch((): NamePruefungLive => ({ stand: "unbekannt" }));
    setPruefung({ name: n, ...r });
  }
  const vorschlaege = status.vorschlaege?.length ? status.vorschlaege : pruefung?.name === name ? (pruefung.vorschlaege ?? []) : [];

  return (
    <form className="panel stapel" id="fast-fertig" action={absenden}>
      <div>
        <h1 style={{ fontSize: 28 }}>{t.titel}</h1>
        <p className="leise">{t.unter}{email ? <> {t.angemeldetAls} <b>{email}</b>.</> : null}</p>
      </div>
      <div className="reihe" style={{ gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="feld" style={{ flex: "1 1 180px" }}>
          <label htmlFor="ff-vorname">{t.vorname}</label>
          <input className="eingabe" id="ff-vorname" name="vorname" defaultValue={vorname} required maxLength={60} autoComplete="given-name" />
        </div>
        <div className="feld" style={{ flex: "1 1 180px" }}>
          <label htmlFor="ff-nachname">{t.nachname}</label>
          <input className="eingabe" id="ff-nachname" name="nachname" defaultValue={nachname} required maxLength={60} autoComplete="family-name" />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="ff-benutzername">{t.benutzername}</label>
        <input
          className="eingabe"
          id="ff-benutzername"
          name="benutzername"
          required
          minLength={3}
          maxLength={30}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.beispielName}
          value={name}
          onChange={(e) => setName(e.target.value.trim().toLowerCase())}
          onBlur={() => name.length >= 3 && void pruefen(name)}
        />
        {pruefung?.name === name && pruefung.stand === "frei" && (
          <span className="hilfe" data-name-stand="frei">
            {t.frei}
          </span>
        )}
        {pruefung?.name === name && pruefung.stand === "vergeben" && (
          <span className="hilfe" data-name-stand="vergeben">
            {m(pruefung.text)}
          </span>
        )}
        {pruefung?.name === name && pruefung.stand === "ungueltig" && <span className="hilfe">{t.ungueltig}</span>}
        {vorschlaege.length > 0 && (
          <div className="reihe" style={{ gap: 6, flexWrap: "wrap", justifyContent: "flex-start" }}>
            <span className="leise klein">{t.freiWaeren}</span>
            {vorschlaege.map((v) => (
              <button key={v} type="button" className="knopf geist klein mono" onClick={() => setName(v)}>
                {v}
              </button>
            ))}
          </div>
        )}
        <span className="hilfe">{t.nameHilfe}</span>
      </div>
      {schueler && (
        <fieldset className="feld" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <legend style={{ padding: 0, fontWeight: 700, marginBottom: 6 }}>{t.alterFrage}</legend>
          <div className="reihe" style={{ gap: 16, justifyContent: "flex-start" }}>
            <label className="reihe" style={{ gap: 6, fontWeight: 500 }}>
              <input type="radio" name="mind14" value="ja" required checked={mind14 === "ja"} onChange={() => setMind14("ja")} /> {t.ja}
            </label>
            <label className="reihe" style={{ gap: 6, fontWeight: 500 }}>
              <input type="radio" name="mind14" value="nein" required checked={mind14 === "nein"} onChange={() => setMind14("nein")} /> {t.nein}
            </label>
          </div>
          <span className="hilfe">{t.alterHilfe}</span>
        </fieldset>
      )}
      {schueler && mind14 === "nein" && (
        <div className="feld">
          <label htmlFor="ff-eltern">
            {t.elternEmail} <span className="leise klein">{t.optional}</span>
          </label>
          <input className="eingabe" id="ff-eltern" name="elternEmail" type="email" autoComplete="off" maxLength={200} placeholder={t.elternBeispiel} />
          <span className="hilfe">{t.elternHilfe}</span>
        </div>
      )}
      <div className="hinweis stapel" style={{ gap: 8 }}>
        <b>{t.statistikTitel}</b>
        <span>
          {t.statistikText}{" "}
          <a href="/datenschutz" target="_blank" rel="noopener">
            {t.datenschutzerklaerung}
          </a>
          {t.akzeptierst}{" "}
          <a href="/nutzungsbedingungen" target="_blank" rel="noopener">
            {t.nutzungsbedingungen}
          </a>
          .
        </span>
        <label className="reihe" style={{ gap: 8, fontWeight: 700, justifyContent: "flex-start" }}>
          <input type="checkbox" name="hinweisGelesen" value="ja" required /> {t.verstanden}
        </label>
      </div>
      {status.fehler && (
        <p className="meldung fehler" role="alert">
          {m(status.fehler)}
        </p>
      )}
      <button className="knopf" type="submit" id="ff-los" disabled={laeuft || status.ok}>
        {laeuft ? t.moment : t.los}
      </button>
    </form>
  );
}
