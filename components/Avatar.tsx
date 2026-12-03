import { AVATAR_FARBEN, avatarText, type Avatar as AvatarDaten, type AvatarFigur, type PersonBild } from "@/lib/avatar";
import { BILD_FARBEN, bildFarbeOder } from "@/lib/konto-bereiche";

/**
 * Etappe 8 · Profilbild einer Person (Daten: lib/avatar.ts).
 * Mit Avatar: Sticker als Inline-SVG – Tinte-Rand, harter Schatten, „Sticker“ um 9° gedreht wie das Logo (lib/logo.ts).
 * Ohne Avatar (oder Schalter „avatar“ aus): Initialen auf der Profilbild-Farbe, wie bisher.
 * Ohne Hooks und ohne Browser-Code – geht in Server- und Client-Komponenten.
 */

const TINTE = "#111111";
const LIMETTE = "#c6f432";

/** Wo bei jeder Figur die Augen sitzen (für die Brille) und wo der Kopf oben endet (Kappe, Dutt, Krone, Kopfhörer) */
const MASSE: Record<AvatarFigur, { auge: [number, number]; augeR: number; oben: number }> = {
  lachen: { auge: [9, -5], augeR: 6.5, oben: -25 },
  brav: { auge: [8, -5], augeR: 5.5, oben: -15 },
  katze: { auge: [6.5, 1], augeR: 5, oben: -16 },
  geist: { auge: [6, -4], augeR: 5, oben: -19 },
  baer: { auge: [6.5, 0], augeR: 5, oben: -16 },
  stern: { auge: [5.5, 0], augeR: 4.5, oben: -21 },
};

function Figur({ figur, s }: { figur: AvatarFigur; s: string }) {
  const linie = { fill: "none", stroke: s, strokeWidth: 3.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (figur) {
    case "lachen":
      return (
        <>
          <circle cx={-9} cy={-5} r={3.4} fill={s} />
          <circle cx={9} cy={-5} r={3.4} fill={s} />
          <path d="M-12 6 Q0 18 12 6" {...linie} strokeWidth={4.2} />
        </>
      );
    case "brav":
      return (
        <>
          <rect x={-17} y={-15} width={34} height={30} rx={7} {...linie} />
          <rect x={-11} y={-8} width={6} height={6} rx={1.5} fill={s} />
          <rect x={5} y={-8} width={6} height={6} rx={1.5} fill={s} />
          <path d="M-7 7 H7" {...linie} />
        </>
      );
    case "katze":
      return (
        <>
          <path d="M-16 -5 L-14 -20 L-5 -13 M16 -5 L14 -20 L5 -13" {...linie} />
          <ellipse cx={0} cy={2} rx={17} ry={15} {...linie} />
          <circle cx={-6.5} cy={1} r={2.6} fill={s} />
          <circle cx={6.5} cy={1} r={2.6} fill={s} />
          <path d="M-2.4 6 H2.4 L0 8.6 Z" fill={s} stroke={s} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M-8 8 L-20 6 M-8 11 L-19 13 M8 8 L20 6 M8 11 L19 13" {...linie} strokeWidth={2} />
        </>
      );
    case "geist":
      return (
        <>
          <path d="M-15 18 V-4 A15 15 0 0 1 15 -4 V18 L10 13.5 L5 18 L0 13.5 L-5 18 L-10 13.5 Z" {...linie} />
          <ellipse cx={-6} cy={-4} rx={2.6} ry={3.6} fill={s} />
          <ellipse cx={6} cy={-4} rx={2.6} ry={3.6} fill={s} />
          <circle cx={0} cy={5} r={2.6} {...linie} strokeWidth={2.4} />
        </>
      );
    case "baer":
      return (
        <>
          <circle cx={-13} cy={-12} r={5.5} {...linie} />
          <circle cx={13} cy={-12} r={5.5} {...linie} />
          <circle cx={0} cy={1} r={17} {...linie} />
          <circle cx={-6.5} cy={0} r={2.5} fill={s} />
          <circle cx={6.5} cy={0} r={2.5} fill={s} />
          <ellipse cx={0} cy={8.5} rx={6} ry={4.5} {...linie} strokeWidth={2.4} />
          <circle cx={0} cy={7.4} r={1.8} fill={s} />
        </>
      );
    case "stern":
      return (
        <>
          <path d="M0 -21 L5.6 -7.7 L20 -6.5 L9.1 3 L12.3 17 L0 9.6 L-12.3 17 L-9.1 3 L-20 -6.5 L-5.6 -7.7 Z" {...linie} />
          <circle cx={-5.5} cy={0} r={2.2} fill={s} />
          <circle cx={5.5} cy={0} r={2.2} fill={s} />
          <path d="M-3.5 5 Q0 8 3.5 5" {...linie} strokeWidth={2.2} />
        </>
      );
  }
}

function Extra({ a, s }: { a: AvatarDaten; s: string }) {
  const m = MASSE[a.figur];
  const linie = { fill: "none", stroke: s, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const o = m.oben;
  switch (a.extra) {
    case "brille": {
      const [x, y] = m.auge;
      return (
        <g {...linie} strokeWidth={2.8}>
          <circle cx={-x} cy={y} r={m.augeR} />
          <circle cx={x} cy={y} r={m.augeR} />
          <path d={`M${-x + m.augeR} ${y} H${x - m.augeR}`} />
        </g>
      );
    }
    case "kappe":
      return (
        <g>
          <path d={`M-17 ${o + 4} Q0 ${o - 20} 17 ${o + 4} Z`} fill={s} stroke={s} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M12 ${o + 4} L28 ${o + 7}`} {...linie} strokeWidth={4} />
        </g>
      );
    case "kopfhoerer":
      return (
        <g>
          <path d={`M-20 3 C-20 ${o - 12} 20 ${o - 12} 20 3`} {...linie} strokeWidth={3.4} />
          <rect x={-25} y={-5} width={8} height={14} rx={3} fill={s} />
          <rect x={17} y={-5} width={8} height={14} rx={3} fill={s} />
        </g>
      );
    case "dutt":
      return (
        <g>
          <circle cx={0} cy={o - 5} r={6.5} fill={s} />
          <path d={`M-5 ${o + 1} H5`} stroke={LIMETTE} strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case "krone":
      return (
        <path
          d={`M-12 ${o + 1} L-12 ${o - 11} L-6 ${o - 5} L0 ${o - 13} L6 ${o - 5} L12 ${o - 11} L12 ${o + 1} Z`}
          fill={LIMETTE}
          stroke={TINTE}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

function Muster({ a, id, s }: { a: AvatarDaten; id: string; s: string }) {
  if (a.muster === "keins") return null;
  const farbe = { stroke: s, strokeOpacity: 0.22 };
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={10} height={10} patternTransform={a.muster === "streifen" ? "rotate(45)" : undefined}>
      {a.muster === "punkte" && <circle cx={5} cy={5} r={1.7} fill={s} fillOpacity={0.24} />}
      {a.muster === "streifen" && <path d="M0 0 V10" strokeWidth={3.4} {...farbe} />}
      {a.muster === "karo" && <path d="M0 0.5 H10 M0.5 0 V10" strokeWidth={1.4} {...farbe} />}
    </pattern>
  );
}

/** Nur das gezeichnete SVG (für Vorschau und Liste) */
export function AvatarSvg({ a, groesse, titel }: { a: AvatarDaten; groesse: number; titel?: string }) {
  const f = AVATAR_FARBEN[a.farbe];
  const s = f.text;
  // gleiche Bausteine = gleiche Definition, darum darf die id mehrfach auf der Seite stehen
  const id = `av-${a.form}-${a.farbe}-${a.muster}`;
  const sticker = a.form === "sticker";
  // Mitte der Figur: rund 49/49, Sticker 48/47 (im gedrehten Kästchen)
  const mitte = sticker ? "translate(48 47)" : "translate(48 49)";
  const flaeche = sticker ? (
    <rect x={15} y={14} width={66} height={66} rx={16} />
  ) : (
    <circle cx={48} cy={48} r={40} />
  );
  return (
    <svg className="avatar-svg" width={groesse} height={groesse} viewBox="0 0 100 100" role="img" aria-label={titel ?? avatarText(a)} data-avatar={`${a.form}.${a.farbe}.${a.figur}.${a.extra}.${a.muster}`}>
      <defs>
        <clipPath id={`${id}-k`}>{flaeche}</clipPath>
        <Muster a={a} id={`${id}-m`} s={s} />
      </defs>
      <g transform={sticker ? "rotate(-9 50 50)" : undefined}>
        {/* harter Schatten (dunkel: hell, wie beim Logo – app/globals.css .avatar-schatten) */}
        {sticker ? <rect className="avatar-schatten" x={20} y={20} width={66} height={66} rx={16} fill={TINTE} /> : <circle className="avatar-schatten" cx={53} cy={54} r={40} fill={TINTE} />}
        {sticker ? <rect x={15} y={14} width={66} height={66} rx={16} fill={f.farbe} /> : <circle cx={48} cy={48} r={40} fill={f.farbe} />}
        {a.muster !== "keins" && (
          <g clipPath={`url(#${id}-k)`}>
            <rect x={0} y={0} width={100} height={100} fill={`url(#${id}-m)`} />
          </g>
        )}
        {sticker ? (
          <rect x={15} y={14} width={66} height={66} rx={16} fill="none" stroke={TINTE} strokeWidth={4} />
        ) : (
          <circle cx={48} cy={48} r={40} fill="none" stroke={TINTE} strokeWidth={4} />
        )}
        <g transform={mitte}>
          <Figur figur={a.figur} s={s} />
          <Extra a={a} s={s} />
        </g>
      </g>
    </svg>
  );
}

/**
 * Profilbild einer Person: Avatar oder Initialen. groesse in px. titel = Text für Screenreader (sonst „Avatar: …“
 * bzw. nichts bei Initialen, weil der Name meist daneben steht).
 */
export default function Avatar({ bild, groesse = 32, className, titel }: { bild: PersonBild; groesse?: number; className?: string; titel?: string }) {
  if (bild.avatar) {
    return (
      <span className={`avatar${className ? ` ${className}` : ""}`} style={{ width: groesse, height: groesse }}>
        <AvatarSvg a={bild.avatar} groesse={groesse} titel={titel} />
      </span>
    );
  }
  const f = BILD_FARBEN[bildFarbeOder(bild.farbe)];
  return (
    <span
      className={`avatar avatar-initialen${className ? ` ${className}` : ""}`}
      style={{ width: groesse, height: groesse, background: f.farbe, color: f.text, fontSize: Math.max(10, Math.round(groesse * 0.38)) }}
      aria-hidden={titel ? undefined : true}
      aria-label={titel}
      role={titel ? "img" : undefined}
    >
      {bild.initialen}
    </span>
  );
}
