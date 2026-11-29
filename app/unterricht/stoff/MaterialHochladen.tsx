"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen as hochladenAllgemein, type Antwort } from "@/lib/browser/hochladen";
import { linkAnlegenAktion, type Ergebnis } from "./aktionen";

type Props = { themaId: string | null; accept: string; typenText: string; maxDateiMb: number; maxVideoMb: number; transkriptAn?: boolean };

type Stand = { name: string; prozent: number; fehler?: string; fertig?: boolean };

/**
 * Material hochladen mit Fortschritt (lib/browser/hochladen.ts): am Stück an url (PUT /api/material/hochladen?…),
 * ab 16 MB in Teilen über /api/material/teile mit denselben Angaben – nach einem Abbruch geht es an derselben Stelle weiter.
 */
export function hochladen(datei: File, url: string, fortschritt: (p: number) => void): Promise<Antwort> {
  return hochladenAllgemein(datei, { einzeln: url, teile: `/api/material/teile${new URL(url, location.href).search}` }, fortschritt);
}

/** Material hochladen (mehrere Dateien auf einmal) und Video-Links hinzufügen */
export default function MaterialHochladen({ themaId, accept, typenText, maxDateiMb, maxVideoMb, transkriptAn = false }: Props) {
  const router = useRouter();
  const eingabe = useRef<HTMLInputElement>(null);
  const [erlaubt, setErlaubt] = useState(false);
  const [staende, setStaende] = useState<Stand[]>([]);
  const [laeuft, setLaeuft] = useState(false);
  const [link, linkAktion, linkLaeuft] = useActionState<Ergebnis | null, FormData>(linkAnlegenAktion, null);

  async function los(liste: FileList | null) {
    if (!liste?.length || !erlaubt) return;
    const dateien = [...liste];
    setStaende(dateien.map((d) => ({ name: d.name, prozent: 0 })));
    setLaeuft(true);
    for (const [i, roh] of dateien.entries()) {
      const datei = await verkleinern(roh);
      const istVideo = /^video\//.test(datei.type) || /\.(mp4|m4v|mov|webm)$/i.test(datei.name);
      const max = (istVideo ? maxVideoMb : maxDateiMb) * 1024 * 1024;
      if (datei.size > max) {
        setStaende((s) =>
          s.map((x, j) =>
            j === i ? { ...x, fehler: istVideo ? `Das Video ist zu groß (höchstens ${maxVideoMb} MB). Die Grenze stellt der Admin ein (Admin → Einstellungen → Material & Videos).` : `zu groß (höchstens ${maxDateiMb} MB)` } : x,
          ),
        );
        continue;
      }
      const p = new URLSearchParams({ name: datei.name, urheberrecht: "1" });
      if (themaId) p.set("thema", themaId);
      const r = await hochladen(datei, `/api/material/hochladen?${p}`, (prozent) => setStaende((s) => s.map((x, j) => (j === i ? { ...x, prozent } : x))));
      setStaende((s) => s.map((x, j) => (j === i ? { ...x, prozent: 100, fertig: r.ok, fehler: r.ok ? undefined : r.text } : x)));
    }
    setLaeuft(false);
    if (eingabe.current) eingabe.current.value = "";
    router.refresh();
  }

  return (
    <div className="stapel" style={{ gap: 12 }}>
      <label className="haken klein">
        <input type="checkbox" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} />
        <span>
          Ich darf dieses Material verwenden: selbst erstellt, frei lizenziert oder nur kleine Teile aus Büchern für meinen Unterricht (§ 42g
          UrhG). Keine ganzen Bücher oder Arbeitsblätter von Verlagen.
        </span>
      </label>
      <div className="reihe">
        <input
          ref={eingabe}
          className="eingabe"
          type="file"
          multiple
          accept={accept}
          disabled={!erlaubt || laeuft}
          onChange={(e) => los(e.target.files)}
          aria-label="Dateien auswählen"
        />
      </div>
      <p className="leise klein">
        {typenText}. Dateien bis {maxDateiMb} MB, Videos bis {maxVideoMb} MB. Fotos werden automatisch verkleinert. GoodNotes: entweder die
        .goodnotes-Datei hochladen (die KI liest eingebettete PDFs und Bilder daraus), als PDF exportieren (am besten lesbar) oder in GoodNotes „Teilen →
        Link“ und den Link unten einfügen.
      </p>
      {transkriptAn && (
        <p className="leise klein transkript-hinweis" style={{ margin: 0 }}>
          🎙️ Videos werden automatisch transkribiert: Die Tonspur (also auch deine Stimme) geht dafür an ElevenLabs. Mit dem Transkript kann die KI
          Seiten aus dem Video bauen und auf Stellen verweisen. Mehr in der <Link href="/datenschutz#elevenlabs">Datenschutzerklärung</Link>.
        </p>
      )}
      {staende.length > 0 && (
        <ul className="upload-liste">
          {staende.map((s, i) => (
            <li key={i} className="reihe" style={{ gap: 8 }}>
              <span className="mono klein">{s.name}</span>
              {s.fehler ? (
                <span className="meldung fehler klein">{s.fehler}</span>
              ) : s.fertig ? (
                <span className="abzeichen gruen">fertig</span>
              ) : (
                <progress max={100} value={s.prozent} style={{ width: 140 }} />
              )}
            </li>
          ))}
        </ul>
      )}
      <form action={linkAktion} className="reihe" style={{ gap: 8 }}>
        {themaId && <input type="hidden" name="themaId" value={themaId} />}
        <input className="eingabe klein-eingabe" name="url" type="url" placeholder="Link: YouTube, GoodNotes, GeoGebra, Webseite …" required />
        <input className="eingabe klein-eingabe" name="titel" placeholder="Titel (optional)" maxLength={200} />
        <button className="knopf geist klein" type="submit" disabled={linkLaeuft}>
          + Link
        </button>
      </form>
      {link && <p className={`meldung ${link.ok ? "ok" : "fehler"} klein`}>{link.text}</p>}
    </div>
  );
}
