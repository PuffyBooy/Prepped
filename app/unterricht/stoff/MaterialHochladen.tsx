"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { verkleinern } from "@/lib/browser/bild";
import { linkAnlegenAktion, type Ergebnis } from "./aktionen";

type Props = { themaId: string | null; accept: string; typenText: string; maxDateiMb: number; maxVideoMb: number; transkriptAn?: boolean };

type Stand = { name: string; prozent: number; fehler?: string; fertig?: boolean };

type Antwort = { ok: boolean; text: string; id?: number };
/** ab dieser Größe in Teilen (lib/teil-upload.ts): bricht die Verbindung ab, geht es an derselben Stelle weiter */
const TEILE_AB = 16 * 1024 * 1024;
const TEIL = 8 * 1024 * 1024;

/** Ein Teil per XMLHttpRequest (für den Fortschritt); wirft bei Netzwerkfehlern */
function teilSchicken(url: string, stueck: Blob, fortschritt: (geladen: number) => void): Promise<Record<string, unknown>> {
  return new Promise((fertig, fehler) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", url);
    xhr.upload.onprogress = (e) => fortschritt(e.loaded);
    xhr.onload = () => {
      try {
        fertig(JSON.parse(xhr.responseText));
      } catch {
        if (xhr.status === 413) fertig({ ok: false, fertig: true, text: "Ein Teil ist zu groß für den Webserver (nginx: client_max_body_size mindestens 20 MB)." });
        else fehler(new Error(`Fehler ${xhr.status}`));
      }
    };
    xhr.onerror = () => fehler(new Error("Verbindung abgebrochen"));
    xhr.send(stueck);
  });
}

const warten = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Große Dateien in Teilen: nach einem Abbruch (oder nach dem Neuladen der Seite) geht es an derselben Stelle weiter */
async function inTeilen(datei: File, url: string, fortschritt: (p: number) => void): Promise<Antwort> {
  const q = new URL(url, location.href).searchParams;
  q.set("groesse", String(datei.size));
  q.set("schluessel", `${datei.name}|${datei.size}|${datei.lastModified}`);
  const start = await fetch(`/api/material/teile?${q}`, { method: "POST" })
    .then((r) => r.json() as Promise<{ ok: boolean; text?: string; id?: string; offset?: number }>)
    .catch(() => ({ ok: false, text: "Verbindung abgebrochen." }) as { ok: false; text: string; id?: string; offset?: number });
  if (!start.ok || !start.id) return { ok: false, text: start.text ?? "Der Upload ließ sich nicht starten." };
  let offset = start.offset ?? 0;
  let versuche = 0;
  while (true) {
    try {
      const a = await teilSchicken(`/api/material/teile?id=${start.id}&offset=${offset}`, datei.slice(offset, offset + TEIL), (geladen) =>
        fortschritt(Math.min(99, Math.round(((offset + geladen) / datei.size) * 100))),
      );
      if (a.fertig) return { ok: Boolean(a.ok), text: String(a.text ?? ""), id: typeof a.id === "number" ? a.id : undefined };
      if (typeof a.offset !== "number") return { ok: false, text: String(a.text ?? "Fehler beim Hochladen.") };
      offset = a.offset;
      versuche = 0;
    } catch {
      // Verbindung weg: kurz warten, beim Server nachfragen, wie weit er ist, und dort weitermachen
      if (++versuche > 10) return { ok: false, text: "Die Verbindung bricht immer wieder ab. Später nochmal dieselbe Datei wählen – es geht dann an derselben Stelle weiter." };
      await warten(Math.min(30_000, 1000 * 2 ** versuche));
      const s = await fetch(`/api/material/teile?id=${start.id}`)
        .then((r) => r.json() as Promise<{ offset?: number }>)
        .catch(() => ({}) as { offset?: number });
      if (typeof s.offset === "number") offset = s.offset;
    }
  }
}

/** Ein Upload mit Fortschritt (XMLHttpRequest, damit man den Balken sieht); große Dateien in Teilen */
export function hochladen(datei: File, url: string, fortschritt: (p: number) => void): Promise<Antwort> {
  if (datei.size > TEILE_AB) return inTeilen(datei, url, fortschritt);
  return new Promise((fertig) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && fortschritt(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        fertig(JSON.parse(xhr.responseText));
      } catch {
        // keine JSON-Antwort = ein Webserver davor (nginx) hat abgelehnt
        fertig({
          ok: false,
          text: xhr.status === 413 ? "Die Datei ist zu groß für den Webserver. Der Admin kann die Grenze unter Admin → Einstellungen → Material & Videos prüfen." : `Fehler (${xhr.status}).`,
        });
      }
    };
    xhr.onerror = () => fertig({ ok: false, text: "Verbindung abgebrochen." });
    xhr.send(datei);
  });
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
