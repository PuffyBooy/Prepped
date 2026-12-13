import type { ComponentData, Data } from "@puckeditor/core";
import type { SeitenBlock } from "@/lib/bloecke";

/**
 * Umwandler zwischen gespeicherten Seiten (lib/bloecke.ts) und den Daten des Puck-Editors – verlustfrei in beide
 * Richtungen: ausPuck(zuPuck(x)) ergibt wieder genau x (auch unbekannte Zusatz-Felder bleiben erhalten).
 *
 * Inhalts-Blöcke: Puck-Typ = Block-Typ, alle Felder außer `typ` liegen 1:1 in `props`.
 * Layout-Blöcke liegen als Puck-Slots vor (`inhalt`), nie als alte „zones“:
 *   abschnitt  ↔ abschnitt  { titel, inhalt }
 *   spalten    ↔ spalten2 / spalten3  { spalte1, spalte2, (spalte3) }
 *   raster     ↔ raster     { karten: [{ titel, inhalt }] }
 *   tabs       ↔ tabs       { tabs: [{ titel, inhalt }] }
 *   aufklappen ↔ aufklappen { titel, offen, inhalt }
 *   vorhersage ↔ vorhersage { frage, antworten, richtig, erklaerung, inhalt }
 *
 * Puck braucht auf der ganzen Seite eindeutige ids. Kommt eine Block-id doppelt (oder leer) vor, bekommt der Puck-Eintrag
 * eine neue id und die alte steht in `props._blockId` – ausPuck stellt sie wieder her.
 */

export type PuckDaten = Data;
type Eintrag = ComponentData;
type Props = Record<string, unknown>;
type Roh = Record<string, unknown>;

/** Puck-Typen der Layout-Blöcke */
export const LAYOUT_KOMPONENTEN = ["abschnitt", "spalten2", "spalten3", "raster", "tabs", "aufklappen", "vorhersage"] as const;
const SPALTEN_SLOTS = ["spalte1", "spalte2", "spalte3"] as const;

export class UmwandlerFehler extends Error {}

/* ------------------------------ bloecke → Puck ------------------------------ */

export function zuPuck(bloecke: SeitenBlock[]): PuckDaten {
  // Alle echten ids vorab merken, damit eine Ausweich-id nie mit einer späteren echten id zusammenfällt
  const echte = new Set<string>();
  const merken = (liste: Roh[]) => {
    for (const b of liste) {
      if (b && typeof b.id === "string") echte.add(b.id);
      for (const k of kinderRoh(b)) merken(k);
    }
  };
  if (Array.isArray(bloecke)) merken(bloecke as unknown as Roh[]);
  const vergeben = new Set<string>();
  const puckId = (blockId: unknown): string => {
    if (typeof blockId === "string" && blockId && !vergeben.has(blockId)) return blockId;
    const basis = typeof blockId === "string" && blockId ? blockId : "block";
    let n = 2;
    while (vergeben.has(`${basis}~${n}`) || echte.has(`${basis}~${n}`)) n++;
    return `${basis}~${n}`;
  };

  const eintrag = (b: Roh): Eintrag => {
    if (!b || typeof b !== "object" || typeof b.typ !== "string") throw new UmwandlerFehler(`Kein gültiger Block: ${JSON.stringify(b)?.slice(0, 80)}`);
    const { id, typ, ...rest } = b;
    const pid = puckId(id);
    vergeben.add(pid);
    // Kopf: Puck-id (+ alte Block-id, falls sie nicht als Puck-id taugt)
    const kopf: Props = { id: pid };
    if (pid !== id) kopf._blockId = id === undefined ? null : id;
    const typS = typ as string;
    switch (typS) {
      case "abschnitt":
      case "aufklappen":
      case "vorhersage": {
        const { bloecke: kinder, ...r } = rest;
        return ein(typS, { ...r, ...kopf, inhalt: liste(kinder) });
      }
      case "spalten": {
        const { spalten, ...r } = rest;
        if (!Array.isArray(spalten) || spalten.length < 2 || spalten.length > 3) throw new UmwandlerFehler(`Spalten-Block ${String(id)}: 2 oder 3 Spalten erwartet`);
        const p: Props = { ...r, ...kopf };
        (spalten as Roh[]).forEach((s, i) => {
          const { bloecke: kinder, ...extra } = s;
          if (Object.keys(extra).length) throw new UmwandlerFehler(`Spalten-Block ${String(id)}: unbekannte Felder in Spalte ${i + 1}`);
          p[SPALTEN_SLOTS[i]] = liste(kinder);
        });
        return ein(spalten.length === 3 ? "spalten3" : "spalten2", p);
      }
      case "raster":
      case "tabs": {
        const feld = typS === "raster" ? "karten" : "tabs";
        const { [feld]: eintraege, ...r } = rest;
        if (!Array.isArray(eintraege)) throw new UmwandlerFehler(`${typS}-Block ${String(id)}: Liste „${feld}“ fehlt`);
        return ein(typS, { ...r, ...kopf, [feld]: (eintraege as Roh[]).map(({ bloecke: kinder, ...e }) => ({ ...e, inhalt: liste(kinder) })) });
      }
      default:
        if ((LAYOUT_KOMPONENTEN as readonly string[]).includes(typS)) throw new UmwandlerFehler(`Block-Typ „${typS}“ ist ein Puck-Name, kein Block-Typ`);
        return ein(typS, { ...rest, ...kopf });
    }
  };
  const liste = (kinder: unknown): Eintrag[] => {
    if (!Array.isArray(kinder)) throw new UmwandlerFehler("Liste von Blöcken erwartet");
    return (kinder as Roh[]).map(eintrag);
  };

  return { root: { props: {} }, content: liste(bloecke) };
}

function ein(type: string, props: Props): Eintrag {
  return { type, props: props as Eintrag["props"] };
}

function kinderRoh(b: Roh): Roh[][] {
  if (!b || typeof b !== "object") return [];
  const aus: Roh[][] = [];
  if (Array.isArray(b.bloecke)) aus.push(b.bloecke as Roh[]);
  for (const feld of ["spalten", "karten", "tabs"]) if (Array.isArray(b[feld])) for (const e of b[feld] as Roh[]) if (e && Array.isArray(e.bloecke)) aus.push(e.bloecke as Roh[]);
  return aus;
}

/* ------------------------------ Puck → bloecke ------------------------------ */

export function ausPuck(daten: PuckDaten): SeitenBlock[] {
  if (daten.zones && Object.values(daten.zones).some((z) => z.length)) throw new UmwandlerFehler("Alte Puck-„zones“ werden nicht unterstützt – Layout-Blöcke nutzen Slots");
  return listeAus(daten.content);
}

function listeAus(inhalt: unknown): SeitenBlock[] {
  if (!Array.isArray(inhalt)) throw new UmwandlerFehler("Slot ohne Liste");
  return (inhalt as Eintrag[]).map(blockAus);
}

function blockAus(e: Eintrag): SeitenBlock {
  const { id: pid, _blockId, ...rest } = e.props as Props;
  const id = _blockId === undefined ? pid : _blockId === null ? undefined : _blockId;
  const kopf = (typ: string): Roh => (id === undefined ? { typ } : { id, typ });
  let b: Roh;
  switch (e.type) {
    case "abschnitt":
    case "aufklappen":
    case "vorhersage": {
      const { inhalt, ...r } = rest;
      b = { ...kopf(e.type), ...r, bloecke: listeAus(inhalt) };
      break;
    }
    case "spalten2":
    case "spalten3": {
      const anzahl = e.type === "spalten3" ? 3 : 2;
      const r: Props = { ...rest };
      const spalten = SPALTEN_SLOTS.slice(0, anzahl).map((s) => {
        const bloecke = listeAus(r[s] ?? []);
        delete r[s];
        return { bloecke };
      });
      delete r.spalte3;
      b = { ...kopf("spalten"), ...r, spalten };
      break;
    }
    case "raster":
    case "tabs": {
      const feld = e.type === "raster" ? "karten" : "tabs";
      const { [feld]: eintraege, ...r } = rest;
      b = {
        ...kopf(e.type),
        ...r,
        [feld]: ((eintraege ?? []) as Roh[]).map(({ inhalt, ...x }) => ({
          ...x,
          bloecke: listeAus(inhalt ?? []),
        })),
      };
      break;
    }
    default:
      b = { ...kopf(e.type), ...rest };
  }
  return b as unknown as SeitenBlock;
}
