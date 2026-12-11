"use client";
import Link from "next/link";
import { useMemo } from "react";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import { merkzettelSchreiben, useMerkzettelRoh, type MerkEintrag } from "@/components/MerkStern";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";
import { useSprache } from "@/components/SprachKontext";
import { SPRACHEN } from "@/lib/sprache";
import { TEXTE } from "./texte";

const gueltig = (e: unknown): e is MerkEintrag => {
  const x = e as Partial<MerkEintrag> | null;
  return !!x && typeof x.id === "string" && typeof x.href === "string" && /^\/(?![/\\])/.test(x.href) && typeof x.titel === "string";
};

/** Die Merkliste aus dem Browser-Speicher, mit Notiz pro Eintrag. */
export default function Merkliste() {
  const roh = useMerkzettelRoh();
  const sprache = useSprache();
  const t = TEXTE[sprache];
  // Schalter „mitdenken“: „Gespeichert ✓“ unter der Notiz, die gerade gespeichert wurde
  const gespeichert = useGespeichert();
  const liste = useMemo<MerkEintrag[]>(() => {
    try {
      const v: unknown = JSON.parse(roh);
      // kommt aus dem Browser-Speicher (kann jedes Skript oder jede Erweiterung ändern): nur gültige Einträge mit
      // Adressen auf dieser Seite („/…“, nicht „//fremd“ oder „javascript:“)
      return Array.isArray(v) ? v.filter(gueltig) : [];
    } catch {
      return [];
    }
  }, [roh]);

  const aendern = (id: string, f: (e: MerkEintrag) => MerkEintrag | null) =>
    merkzettelSchreiben(liste.map((e) => (e.id === id ? f(e) : e)).filter((e): e is MerkEintrag => e !== null));

  if (liste.length === 0) {
    return (
      <LeerZustand ikon="stern" text={t.leer} knopf={{ href: "/faecher", text: t.zuFaechern }} />
    );
  }
  return (
    <ul className="wunsch-liste">
      {liste.map((e) => (
        <li key={e.id} className="wunsch">
          <div className="wunsch-kopf">
            <span className="abzeichen grau">{e.unter}</span>
            <span className="leise klein mono">{new Date(e.zeit).toLocaleDateString(SPRACHEN[sprache].intl, { day: "numeric", month: "short" })}</span>
          </div>
          <Link href={e.href} className="wunsch-text" style={{ fontWeight: 700 }}>
            <Ikon name="stern" groesse={16} /> {e.titel}
          </Link>
          <input
            className="eingabe klein-eingabe"
            defaultValue={e.notiz ?? ""}
            maxLength={300}
            placeholder={t.notizPlatzhalter}
            aria-label={t.notizZu(e.titel)}
            onBlur={(ev) => {
              const notiz = ev.target.value.trim();
              if (notiz !== (e.notiz ?? "")) void gespeichert.merken(() => aendern(e.id, (x) => ({ ...x, notiz })), e.id);
            }}
          />
          <div className="reihe" style={{ gap: 6 }}>
            <Link href={e.href} className="knopf geist klein">
              {t.oeffnen}
            </Link>
            <button type="button" className="knopf warn klein" onClick={() => aendern(e.id, () => null)}>
              {t.entfernen}
            </button>
            <Gespeichert g={gespeichert} fuer={e.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}
