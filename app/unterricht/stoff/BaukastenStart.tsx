"use client";
import "./baukasten-start.css";
import Link from "next/link";
import { useActionState, useState } from "react";
import Auswahl from "@/components/Auswahl";
import Ikon, { type IkonName } from "@/components/Ikon";
import { themaUndSeiteNeuAktion, type Ergebnis } from "./aktionen";

type Weg = "material" | "vorlage" | "leer";

const WEGE: { id: Weg; titel: string; text: string; knopf: string; ikon: IkonName; los: string }[] = [
  {
    id: "material",
    titel: "Stoff hochladen, KI baut die Themen",
    text: "Fotos vom Heft, PDFs, Folien oder Mitschriften hochladen. Die KI erkennt Fach und Themen selbst und baut Entwürfe – kein Thema vorher anlegen.",
    knopf: "Stoff hochladen",
    ikon: "kamera",
    los: "",
  },
  {
    id: "vorlage",
    titel: "Aus Vorlage",
    text: "Fertiges Gerüst wählen, z. B. Lernseite, Übungsblatt oder Begriffe als Karten.",
    knopf: "Vorlage wählen",
    ikon: "uebersicht",
    los: "Weiter zu den Vorlagen",
  },
  { id: "leer", titel: "Leere Seite", text: "Selbst bauen, Baustein für Baustein.", knopf: "Leer starten", ikon: "stift", los: "Seite anlegen und öffnen" },
];

const SCHRITTE = [
  { titel: "Thema anlegen", text: "Der Ordner für deine Seiten, z. B. „Fotosynthese“." },
  { titel: "Seiten bauen", text: "Mit KI, Vorlage oder leer. Alles bleibt Entwurf." },
  { titel: "Für die Klasse freigeben", text: "Thema einem Kurs geben und Seite veröffentlichen." },
];

/**
 * Leerer Baukasten (noch keine eigenen Themen): drei Wege zur ersten Lernseite. „Stoff hochladen“ führt zum automatischen
 * Themen-Bauer (Admin: /admin/hochladen, Lehrkraft: /unterricht/stoff/hochladen) – die KI legt die Themen selbst an.
 * Vorlage und Leer fragen kurz nach Fach und Thema und legen Thema und Seite in einem Schritt an (aktionen.ts themaUndSeiteNeuAktion).
 */
export default function BaukastenStart({ faecher, hochladenHref }: { faecher: { slug: string; name: string }[]; hochladenHref: string }) {
  const [weg, setWeg] = useState<Weg | null>(null);
  const [fach, setFach] = useState(faecher[0]?.slug ?? "__neu");
  const [erg, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(themaUndSeiteNeuAktion, null);
  const gewaehlt = WEGE.find((w) => w.id === weg);

  return (
    <section className="bks" aria-labelledby="bks-titel" data-baukasten-start>
      <div className="bks-kopf">
        <span className="ikon-kachel lime bks-kachel">
          <Ikon name="stoff" />
        </span>
        <div>
          <h2 id="bks-titel">Noch nichts gebaut – bau deine erste Lernseite</h2>
          <p>Eine Lernseite ist das, was deine Klasse am Handy durcharbeitet: Erklärung, Beispiele, Quiz.</p>
        </div>
      </div>

      <div className="bks-wege">
        {WEGE.map((w, i) => (
          <div key={w.id} className={`bks-weg${i === 0 ? " sticker gerade" : ""}${weg === w.id ? " an" : ""}`} data-weg={w.id}>
            <span className={`ikon-kachel${i === 0 ? " lime" : ""}`}>
              <Ikon name={w.ikon} />
            </span>
            <b>{w.titel}</b>
            <p>{w.text}</p>
            {w.id === "material" ? (
              // Automatischer Themen-Bauer: kein Thema vorher anlegen, die KI erkennt Fach und Themen selbst
              <Link href={hochladenHref} className="knopf klein lime">
                <Ikon name="kamera" groesse={16} />
                {w.knopf}
              </Link>
            ) : (
              <button
                type="button"
                className="knopf klein geist"
                aria-expanded={weg === w.id}
                aria-controls="bks-formular"
                onClick={() => setWeg(w.id)}
              >
                {w.knopf}
              </button>
            )}
          </div>
        ))}
      </div>

      {gewaehlt && (
        <form id="bks-formular" action={aktion} className="bks-formular">
          <input type="hidden" name="weg" value={gewaehlt.id} />
          <p className="bks-frage">
            <b>{gewaehlt.titel}:</b> Wo kommt die Seite hin?
          </p>
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="bks-fach">Fach</label>
              <Auswahl className="eingabe" id="bks-fach" name="fach" value={fach} onChange={(e) => setFach(e.target.value)}>
                {faecher.map((f) => (
                  <option key={f.slug} value={f.slug}>
                    {f.name}
                  </option>
                ))}
                <option value="__neu">+ neues Fach …</option>
              </Auswahl>
            </div>
            {fach === "__neu" && (
              <div className="feld">
                <label htmlFor="bks-fachname">Name des neuen Fachs</label>
                <input className="eingabe" id="bks-fachname" name="fachName" required maxLength={40} placeholder="z. B. Geschichte" />
              </div>
            )}
            <div className="feld">
              <label htmlFor="bks-titel-thema">Thema</label>
              <input className="eingabe" id="bks-titel-thema" name="titel" required minLength={2} maxLength={120} placeholder="z. B. Fotosynthese" autoFocus />
            </div>
          </div>
          {erg && !erg.ok && <p className="meldung fehler klein">{erg.text}</p>}
          <div className="reihe">
            <button className="knopf lime" type="submit" disabled={laeuft}>
              <Ikon name="pfeil" groesse={18} />
              {laeuft ? "Wird angelegt …" : gewaehlt.los}
            </button>
            <button className="knopf geist" type="button" onClick={() => setWeg(null)}>
              Abbrechen
            </button>
          </div>
        </form>
      )}

      <ol className="bks-schritte">
        {SCHRITTE.map((s, i) => (
          <li key={s.titel}>
            <span className={`bks-nr${i === 0 ? " an" : ""}`}>{i + 1}</span>
            <div>
              <b>{s.titel}</b>
              <p>{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
