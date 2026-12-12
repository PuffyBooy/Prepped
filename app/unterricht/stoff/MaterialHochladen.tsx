"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen as hochladenAllgemein, type Antwort } from "@/lib/browser/hochladen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { linkAnlegenAktion, type Ergebnis } from "./aktionen";
import { TEXTE } from "./texte";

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
  const tx = TEXTE[useSprache()];
  const t = tx.hochladenKomp;
  const m = useMeldung();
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
            j === i ? { ...x, fehler: istVideo ? t.videoZuGross(maxVideoMb) : t.zuGross(maxDateiMb) } : x,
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
        <span>{t.erlaubt}</span>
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
          aria-label={t.dateienWaehlen}
        />
      </div>
      <p className="leise klein">
        {t.hinweis(t.typen(typenText), maxDateiMb, maxVideoMb)}
      </p>
      {transkriptAn && (
        <p className="leise klein transkript-hinweis" style={{ margin: 0 }}>
          {t.transkript}
          <Link href="/datenschutz#elevenlabs">{t.datenschutz}</Link>.
        </p>
      )}
      {staende.length > 0 && (
        <ul className="upload-liste">
          {staende.map((s, i) => (
            <li key={i} className="reihe" style={{ gap: 8 }}>
              <span className="mono klein">{s.name}</span>
              {s.fehler ? (
                <span className="meldung fehler klein">{m(s.fehler)}</span>
              ) : s.fertig ? (
                <span className="abzeichen gruen">{t.fertig}</span>
              ) : (
                <progress max={100} value={s.prozent} style={{ width: 140 }} />
              )}
            </li>
          ))}
        </ul>
      )}
      <form action={linkAktion} className="reihe" style={{ gap: 8 }}>
        {themaId && <input type="hidden" name="themaId" value={themaId} />}
        <input className="eingabe klein-eingabe" name="url" type="url" placeholder={t.linkPlatzhalter} required />
        <input className="eingabe klein-eingabe" name="titel" placeholder={t.titelOptional} maxLength={200} />
        <button className="knopf geist klein" type="submit" disabled={linkLaeuft}>
          {t.link}
        </button>
      </form>
      {link && <p className={`meldung ${link.ok ? "ok" : "fehler"} klein`}>{m(link.text)}</p>}
    </div>
  );
}
