"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { benutzernameFrei, type NamePruefungLive } from "@/app/registrieren/aktionen";
import { fastFertig, type FastFertigStatus } from "./aktionen";

/**
 * Etappe 9 · „Fast fertig“ (Entwurf „Anmelden mit Apple und Google“): nach dem ersten Anmelden mit Google/Apple.
 * Zeigt app/layout.tsx statt der Seite, solange das Konto keinen Benutzernamen hat. Name kommt von Google, der Rest
 * von dir: Benutzername (live geprüft wie beim Registrieren), Alter, Hinweis zur Statistik.
 */
export default function FastFertig({ vorname, nachname, email }: { vorname: string; nachname: string; email: string | null }) {
  const router = useRouter();
  const [status, absenden, laeuft] = useActionState<FastFertigStatus, FormData>(fastFertig, {});
  const [mind14, setMind14] = useState<"" | "ja" | "nein">("");
  const [name, setName] = useState("");
  const [pruefung, setPruefung] = useState<({ name: string } & NamePruefungLive) | null>(null);

  useEffect(() => {
    if (status.ok) router.refresh();
  }, [status.ok, router]);

  async function pruefen(n: string) {
    const r = await benutzernameFrei(n, vorname, nachname).catch((): NamePruefungLive => ({ stand: "unbekannt" }));
    setPruefung({ name: n, ...r });
  }
  const vorschlaege = status.vorschlaege?.length ? status.vorschlaege : pruefung?.name === name ? (pruefung.vorschlaege ?? []) : [];

  return (
    <form className="panel stapel" id="fast-fertig" action={absenden}>
      <div>
        <h1 style={{ fontSize: 28 }}>Fast fertig</h1>
        <p className="leise">Noch drei Sachen, dann geht&apos;s los.{email ? <> Angemeldet als <b>{email}</b>.</> : null}</p>
      </div>
      <div className="reihe" style={{ gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="feld" style={{ flex: "1 1 180px" }}>
          <label htmlFor="ff-vorname">Vorname</label>
          <input className="eingabe" id="ff-vorname" name="vorname" defaultValue={vorname} required maxLength={60} autoComplete="given-name" />
        </div>
        <div className="feld" style={{ flex: "1 1 180px" }}>
          <label htmlFor="ff-nachname">Nachname</label>
          <input className="eingabe" id="ff-nachname" name="nachname" defaultValue={nachname} required maxLength={60} autoComplete="family-name" />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="ff-benutzername">Benutzername</label>
        <input
          className="eingabe"
          id="ff-benutzername"
          name="benutzername"
          required
          minLength={3}
          maxLength={30}
          autoCapitalize="none"
          spellCheck={false}
          placeholder="z. B. lena.m"
          value={name}
          onChange={(e) => setName(e.target.value.trim().toLowerCase())}
          onBlur={() => name.length >= 3 && void pruefen(name)}
        />
        {pruefung?.name === name && pruefung.stand === "frei" && (
          <span className="hilfe" data-name-stand="frei">
            Frei.
          </span>
        )}
        {pruefung?.name === name && pruefung.stand === "vergeben" && (
          <span className="hilfe" data-name-stand="vergeben">
            {pruefung.text}
          </span>
        )}
        {pruefung?.name === name && pruefung.stand === "ungueltig" && <span className="hilfe">3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.</span>}
        {vorschlaege.length > 0 && (
          <div className="reihe" style={{ gap: 6, flexWrap: "wrap", justifyContent: "flex-start" }}>
            <span className="leise klein">Frei wären:</span>
            {vorschlaege.map((v) => (
              <button key={v} type="button" className="knopf geist klein mono" onClick={() => setName(v)}>
                {v}
              </button>
            ))}
          </div>
        )}
        <span className="hilfe">So kennen dich andere in Prepped. Damit meldest du dich auch ohne Google an (Code per Mail).</span>
      </div>
      <fieldset className="feld" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <legend style={{ padding: 0, fontWeight: 700, marginBottom: 6 }}>
          Bist du mindestens 14 Jahre alt? <span className="leise klein">für Schüler:innen</span>
        </legend>
        <div className="reihe" style={{ gap: 16, justifyContent: "flex-start" }}>
          <label className="reihe" style={{ gap: 6, fontWeight: 500 }}>
            <input type="radio" name="mind14" value="ja" checked={mind14 === "ja"} onChange={() => setMind14("ja")} /> Ja
          </label>
          <label className="reihe" style={{ gap: 6, fontWeight: 500 }}>
            <input type="radio" name="mind14" value="nein" checked={mind14 === "nein"} onChange={() => setMind14("nein")} /> Nein
          </label>
        </div>
        <span className="hilfe">Unter 14 brauchen die KI-Funktionen die Zustimmung deiner Eltern. Alles andere geht sofort. Wir speichern kein Geburtsdatum.</span>
      </fieldset>
      {mind14 === "nein" && (
        <div className="feld">
          <label htmlFor="ff-eltern">
            E-Mail deiner Eltern <span className="leise klein">optional</span>
          </label>
          <input className="eingabe" id="ff-eltern" name="elternEmail" type="email" autoComplete="off" maxLength={200} placeholder="eltern@beispiel.at" />
          <span className="hilfe">Deine Eltern bekommen eine Mail und können mit einem Klick zustimmen. Geht auch später unter „Mein Konto“.</span>
        </div>
      )}
      <div className="hinweis stapel" style={{ gap: 8 }}>
        <b>Hinweis zur Statistik</b>
        <span>
          Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem
          KI-Tutor stellst (nach 30 Tagen nur noch ohne deinen Namen). Von Google bzw. Apple übernehmen wir nur Name und E-Mail-Adresse. Alles Weitere
          steht in der{" "}
          <a href="/datenschutz" target="_blank" rel="noopener">
            Datenschutzerklärung
          </a>
          . Mit dem Weitermachen akzeptierst du die{" "}
          <a href="/nutzungsbedingungen" target="_blank" rel="noopener">
            Nutzungsbedingungen
          </a>
          .
        </span>
        <label className="reihe" style={{ gap: 8, fontWeight: 700, justifyContent: "flex-start" }}>
          <input type="checkbox" name="hinweisGelesen" value="ja" required /> Verstanden
        </label>
      </div>
      {status.fehler && (
        <p className="meldung fehler" role="alert">
          {status.fehler}
        </p>
      )}
      <button className="knopf" type="submit" id="ff-los" disabled={laeuft || status.ok}>
        {laeuft ? "Einen Moment …" : "Los geht's"}
      </button>
    </form>
  );
}
