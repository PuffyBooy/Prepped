"use client";
import Link from "next/link";
import { useMemo } from "react";
import { merkzettelSchreiben, useMerkzettelRoh, type MerkEintrag } from "@/components/MerkStern";

/** Die Merkliste aus dem Browser-Speicher, mit Notiz pro Eintrag. */
export default function Merkliste() {
  const roh = useMerkzettelRoh();
  const liste = useMemo<MerkEintrag[]>(() => {
    try {
      const v = JSON.parse(roh);
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }, [roh]);

  const aendern = (id: string, f: (e: MerkEintrag) => MerkEintrag | null) =>
    merkzettelSchreiben(liste.map((e) => (e.id === id ? f(e) : e)).filter((e): e is MerkEintrag => e !== null));

  if (liste.length === 0) {
    return (
      <p className="panel leise">
        Noch nichts gemerkt. Drück bei einem Thema oder Bereich auf <b>☆ Merken</b>, dann landet es hier.
      </p>
    );
  }
  return (
    <ul className="wunsch-liste">
      {liste.map((e) => (
        <li key={e.id} className="wunsch">
          <div className="wunsch-kopf">
            <span className="abzeichen grau">{e.unter}</span>
            <span className="leise klein mono">{new Date(e.zeit).toLocaleDateString("de-AT", { day: "numeric", month: "short" })}</span>
          </div>
          <Link href={e.href} className="wunsch-text" style={{ fontWeight: 700 }}>
            ★ {e.titel}
          </Link>
          <input
            className="eingabe klein-eingabe"
            defaultValue={e.notiz ?? ""}
            maxLength={300}
            placeholder="Notiz, z. B. „Seite 3 nochmal anschauen“"
            aria-label={`Notiz zu ${e.titel}`}
            onBlur={(ev) => {
              const notiz = ev.target.value.trim();
              if (notiz !== (e.notiz ?? "")) aendern(e.id, (x) => ({ ...x, notiz }));
            }}
          />
          <div className="reihe" style={{ gap: 6 }}>
            <Link href={e.href} className="knopf geist klein">
              Öffnen
            </Link>
            <button type="button" className="knopf warn klein" onClick={() => aendern(e.id, () => null)}>
              Entfernen
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
