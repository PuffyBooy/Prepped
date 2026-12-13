"use client";
/**
 * Gemeinsame Zeichnungen (Beschreibung: lib/zeichnung-schema.ts) – für den KI-Tutor (components/TutorZeichnung.tsx) und
 * die Lernseiten-Bausteine „geometrie“ und „diagramm“ (components/bloecke/Anschaulich.tsx). Gezeichnet wird nur aus der
 * geprüften Beschreibung – Texte gehen als Text in SVG/HTML (React schützt sie), Farben kommen aus den
 * Farbmodus-Variablen (hell/dunkel). Aussehen: app/globals.css (.tz-…).
 */
import { zeichnungKurz } from "@/lib/zeichnung";
import type { DiagrammZeichnung, GeometrieZeichnung } from "@/lib/zeichnung-schema";
import { zahlText } from "@/lib/rechnen";

const FARBEN = ["var(--accent)", "var(--pi)", "var(--good)", "var(--gold)", "color-mix(in srgb, var(--accent) 45%, var(--card))", "color-mix(in srgb, var(--pi) 45%, var(--card))", "color-mix(in srgb, var(--good) 45%, var(--card))", "color-mix(in srgb, var(--gold) 45%, var(--card))"];

type P = { x: number; y: number };
const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y });
const laenge = (a: P) => Math.hypot(a.x, a.y) || 1;
const einheit = (a: P): P => ({ x: a.x / laenge(a), y: a.y / laenge(a) });

/* ------------------------------ Geometrie ------------------------------ */

/**
 * Geometrie-Skizze. `stufe` (Schritt-für-Schritt-Aufbau): nur Teile mit schritt ≤ stufe; ohne stufe ist alles sichtbar.
 * Teile, die genau in dieser Stufe dazukommen, blenden sanft ein (.tz-neu; nicht bei „Bewegung reduzieren“).
 * Der Ausschnitt richtet sich immer nach ALLEN Punkten – so springt die Skizze beim Aufbauen nicht.
 */
export function Geometrie({ g, stufe }: { g: GeometrieZeichnung; stufe?: number }) {
  const sichtbar = (sch: number) => stufe === undefined || sch <= stufe;
  const neu = (sch: number) => (stufe !== undefined && stufe > 0 && sch === stufe ? " tz-neu" : "");
  // Koordinaten der KI → Bildpunkte: einpassen in höchstens 360 × 250, Rand für Beschriftungen
  const R = 44;
  // links/rechts so viel Rand, dass lange Beschriftungen („b = 3 cm“) nicht abgeschnitten werden (Schrift ≈ 9,2 px je Zeichen)
  const lang = Math.max(0, ...g.strecken.map((x) => x.label.length), ...g.kreise.map((x) => x.label.length / 2));
  const RX = Math.max(R, 18 + lang * 9.2);
  const xs = [...g.punkte.map((p) => p.x), ...g.kreise.flatMap((k) => { const m = g.punkte.find((p) => p.name === k.mitte)!; return [m.x - k.radius, m.x + k.radius]; })];
  const ys = [...g.punkte.map((p) => p.y), ...g.kreise.flatMap((k) => { const m = g.punkte.find((p) => p.name === k.mitte)!; return [m.y - k.radius, m.y + k.radius]; })];
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX || 1, h = maxY - minY || 1;
  const s = Math.min(300 / w, 210 / h);
  const breite = w * s + 2 * RX, hoehe = h * s + 2 * R;
  const bild = (x: number, y: number): P => ({ x: RX + (x - minX) * s, y: R + (maxY - y) * s });
  const pt = new Map(g.punkte.map((p) => [p.name, bild(p.x, p.y)]));
  const mitte = { x: [...pt.values()].reduce((a, p) => a + p.x, 0) / pt.size, y: [...pt.values()].reduce((a, p) => a + p.y, 0) / pt.size };
  // vom Schwerpunkt weg (für Beschriftungen außen)
  const weg = (p: P, d: number): P => { const u = einheit(sub(p, mitte)); return { x: p.x + u.x * d, y: p.y + u.y * d }; };
  // Strecken: Kanten der Vielecke + eigene Strecken (Beschriftung aus den Strecken)
  type Kante = { von: string; bis: string; label: string; gestrichelt: boolean; schritt: number };
  const kanten = new Map<string, Kante>();
  const schluessel = (a: string, b: string) => [a, b].sort().join("|");
  for (const poly of g.polygone)
    poly.ecken.forEach((a, i) => {
      const bis = poly.ecken[(i + 1) % poly.ecken.length];
      kanten.set(schluessel(a, bis), { von: a, bis, label: "", gestrichelt: false, schritt: poly.schritt });
    });
  for (const st of g.strecken) {
    const k = schluessel(st.von, st.bis);
    const alt = kanten.get(k);
    // eine eigene Strecke auf einer Vieleck-Kante: Linie ab dem früheren Schritt, Beschriftung ab ihrem eigenen
    kanten.set(k, { ...st, schritt: alt ? Math.min(alt.schritt, st.schritt) : st.schritt, ...(alt ? { labelSchritt: st.schritt } : {}) } as Kante);
  }
  const kantenListe = [...kanten.values()] as (Kante & { labelSchritt?: number })[];
  // Beschriftung neben einem Punkt in Richtung r: links davon rechtsbündig, rechts davon linksbündig
  const text = (p: P, r: P, inhalt: string, key: string, klasse = "tz-text") => (
    <text key={key} x={p.x} y={p.y} className={klasse} textAnchor={r.x > 0.35 ? "start" : r.x < -0.35 ? "end" : "middle"} dominantBaseline="middle">
      {inhalt}
    </text>
  );
  return (
    <svg viewBox={`0 0 ${breite.toFixed(1)} ${hoehe.toFixed(1)}`} className="tz-svg" role="img" aria-label={zeichnungKurz(g)} style={{ maxHeight: 340 }}>
      {g.polygone.map((poly, i) =>
        sichtbar(poly.schritt) ? <polygon key={`p${i}`} points={poly.ecken.map((e) => `${pt.get(e)!.x},${pt.get(e)!.y}`).join(" ")} className={(poly.gefuellt ? "tz-flaeche" : "tz-leer") + neu(poly.schritt)} /> : null,
      )}
      {g.kreise.map((k, i) => {
        if (!sichtbar(k.schritt)) return null;
        const m = pt.get(k.mitte)!;
        return <circle key={`k${i}`} cx={m.x} cy={m.y} r={k.radius * s} className={"tz-leer" + neu(k.schritt)} />;
      })}
      {kantenListe.map((k, i) => {
        if (!sichtbar(k.schritt)) return null;
        const a = pt.get(k.von)!, b = pt.get(k.bis)!;
        return <line key={`s${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={"tz-linie" + neu(k.schritt)} strokeDasharray={k.gestrichelt ? "6 5" : undefined} />;
      })}
      {g.rechte_winkel.map((rw, i) => {
        if (!sichtbar(rw.schritt)) return null;
        const sp = pt.get(rw.scheitel)!, u = einheit(sub(pt.get(rw.a)!, sp)), v = einheit(sub(pt.get(rw.b)!, sp)), d = 12;
        return <path key={`r${i}`} d={`M${sp.x + u.x * d},${sp.y + u.y * d} L${sp.x + (u.x + v.x) * d},${sp.y + (u.y + v.y) * d} L${sp.x + v.x * d},${sp.y + v.y * d}`} className={"tz-marke" + neu(rw.schritt)} />;
      })}
      {g.winkel.map((wk, i) => {
        if (!sichtbar(wk.schritt)) return null;
        const sp = pt.get(wk.scheitel)!, u = einheit(sub(pt.get(wk.a)!, sp)), v = einheit(sub(pt.get(wk.b)!, sp)), r = 22;
        // kleiner Bogen von u nach v; Richtung über das Kreuzprodukt
        const gross = 0;
        const sweep = u.x * v.y - u.y * v.x > 0 ? 1 : 0;
        const mittig = einheit({ x: u.x + v.x, y: u.y + v.y });
        return (
          <g key={`w${i}`} className={neu(wk.schritt).trim() || undefined}>
            <path d={`M${sp.x + u.x * r},${sp.y + u.y * r} A${r},${r} 0 ${gross} ${sweep} ${sp.x + v.x * r},${sp.y + v.y * r}`} className="tz-marke" />
            {wk.label && text({ x: sp.x + mittig.x * (r + 12), y: sp.y + mittig.y * (r + 12) }, mittig, wk.label, `wl${i}`)}
          </g>
        );
      })}
      {kantenListe.map((k, i) => {
        const ls = k.labelSchritt ?? k.schritt;
        if (!k.label || !sichtbar(ls)) return null;
        const a = pt.get(k.von)!, b = pt.get(k.bis)!;
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        // Normale zur Strecke, die vom Schwerpunkt weg zeigt
        const n = einheit({ x: -(b.y - a.y), y: b.x - a.x });
        const raus = (m.x - mitte.x) * n.x + (m.y - mitte.y) * n.y >= 0 ? 1 : -1;
        const r = { x: n.x * raus, y: n.y * raus };
        return text({ x: m.x + r.x * 12, y: m.y + r.y * 12 }, r, k.label, `sl${i}`, "tz-text" + neu(ls));
      })}
      {g.kreise.map((k, i) => (k.label && sichtbar(k.schritt) ? text({ x: pt.get(k.mitte)!.x, y: pt.get(k.mitte)!.y - k.radius * s - 12 }, { x: 0, y: -1 }, k.label, `kl${i}`, "tz-text" + neu(k.schritt)) : null))}
      {g.punkte
        .filter((p) => p.zeigen && sichtbar(p.schritt))
        .map((p) => {
          const b = pt.get(p.name)!;
          return (
            <g key={`pt${p.name}`} className={neu(p.schritt).trim() || undefined}>
              <circle cx={b.x} cy={b.y} r={3.5} className="tz-punkt" />
              {text(weg(b, 14), einheit(sub(b, mitte)), p.name, `pn${p.name}`, "tz-text tz-name")}
            </g>
          );
        })}
    </svg>
  );
}

/* ------------------------------ Diagramme ------------------------------ */

function schoeneSchritte(min: number, max: number, teile = 8) {
  const roh = (max - min) / teile;
  const p = 10 ** Math.floor(Math.log10(roh));
  const g = [1, 2, 5, 10].map((f) => f * p).find((x) => x >= roh) ?? roh;
  const aus: number[] = [];
  for (let v = Math.ceil(min / g) * g; v <= max + 1e-9 && aus.length < 30; v += g) aus.push(Math.round(v * 1e9) / 1e9);
  return aus;
}

/** Balken; `werteZeigen` = false: statt der Zahlen eine Skala darunter (zum Ablesen) */
function Balken({ d, werteZeigen = true }: { d: DiagrammZeichnung; werteZeigen?: boolean }) {
  const negativ = d.werte.some((w) => w.wert < 0);
  const ohneZahlen = !werteZeigen && !negativ;
  const roh = Math.max(...d.werte.map((w) => Math.abs(w.wert))) || 1;
  // Skala mit etwa 4 runden Schritten; reicht sie nicht ganz bis zum größten Wert, kommt ein Strich dazu
  const skala = ohneZahlen ? schoeneSchritte(0, roh, 4) : [];
  const weite = skala.length > 1 ? skala[1] - skala[0] : roh;
  const letzter = skala.at(-1) ?? roh;
  const striche = letzter < roh - 1e-9 ? [...skala, Math.round((letzter + weite) * 1e9) / 1e9] : skala;
  const groesst = ohneZahlen ? (striche.at(-1) ?? roh) : roh;
  return (
    <ul className={`tz-balken${ohneZahlen ? " tz-balken-skala" : ""}`}>
      {d.werte.map((w, i) => (
        <li key={i}>
          <span>{w.label}</span>
          <i>
            <s style={{ width: `${(Math.abs(w.wert) / groesst) * 100}%`, background: w.wert < 0 ? "var(--pi)" : "var(--accent)" }} />
          </i>
          {ohneZahlen ? (
            <b aria-hidden />
          ) : (
            <b>
              {zahlText(w.wert, 3)}
              {d.einheit ? ` ${d.einheit}` : ""}
            </b>
          )}
        </li>
      ))}
      {ohneZahlen && (
        <li className="tz-skala" aria-hidden>
          <span>{d.einheit}</span>
          <i>
            {striche.map((t) => (
              <em key={t} style={{ left: `${(t / groesst) * 100}%` }}>
                {zahlText(t, 3)}
              </em>
            ))}
          </i>
          <b />
        </li>
      )}
    </ul>
  );
}

export function Kreis({ d }: { d: DiagrammZeichnung }) {
  const summe = d.werte.reduce((s, w) => s + w.wert, 0);
  const r = 80;
  // Startwinkel jedes Stücks: Summe der Anteile davor (oben beginnen)
  const starts = d.werte.map((_, i) => -Math.PI / 2 + (d.werte.slice(0, i).reduce((s, w) => s + w.wert, 0) / summe) * 2 * Math.PI);
  return (
    <div className="tz-kreis">
      <svg viewBox="-90 -90 180 180" role="img" aria-label={zeichnungKurz(d)}>
        {d.werte.map((w, i) => {
          const anteil = w.wert / summe;
          if (anteil >= 0.9999) return <circle key={i} r={r} fill={FARBEN[i % FARBEN.length]} />;
          const a = starts[i];
          const b = a + anteil * 2 * Math.PI;
          return <path key={i} d={`M0,0 L${r * Math.cos(a)},${r * Math.sin(a)} A${r},${r} 0 ${anteil > 0.5 ? 1 : 0} 1 ${r * Math.cos(b)},${r * Math.sin(b)} Z`} fill={FARBEN[i % FARBEN.length]} className="tz-stueck" />;
        })}
      </svg>
      <ul>
        {d.werte.map((w, i) => (
          <li key={i}>
            <span className="bk-farbpunkt" style={{ background: FARBEN[i % FARBEN.length] }} aria-hidden />
            {w.label}
            <b>{zahlText((w.wert / summe) * 100, 1)} %</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Zahlenstrahl({ d }: { d: DiagrammZeichnung }) {
  const min = d.min!, max = d.max!;
  const W = 360, R = 20, y = 52;
  const sx = (v: number) => R + ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (W - 2 * R);
  const ticks = schoeneSchritte(min, max);
  return (
    <svg viewBox={`0 0 ${W} 90`} className="tz-svg" role="img" aria-label={zeichnungKurz(d)}>
      {d.bereiche.map((b, i) => (
        <g key={`b${i}`}>
          <line x1={sx(b.von)} x2={sx(b.bis)} y1={y - 12} y2={y - 12} className="tz-bereich" />
          {[[b.von, b.von_offen], [b.bis, b.bis_offen]].map(([v, offen], j) => (
            <circle key={j} cx={sx(v as number)} cy={y - 12} r={5} className={offen ? "tz-offen" : "tz-zu"} />
          ))}
          {b.label && (
            <text x={(sx(b.von) + sx(b.bis)) / 2} y={y - 26} className="tz-text" textAnchor="middle">
              {b.label}
            </text>
          )}
        </g>
      ))}
      <line x1={R / 2} x2={W - R / 2} y1={y} y2={y} className="tz-linie" />
      <path d={`M${W - R / 2 - 7},${y - 5} L${W - R / 2},${y} L${W - R / 2 - 7},${y + 5}`} className="tz-marke" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={y - 4} y2={y + 4} className="tz-linie" />
          <text x={sx(t)} y={y + 18} className="tz-zahl" textAnchor="middle">
            {zahlText(t, 3)}
          </text>
        </g>
      ))}
      {d.markierungen.map((m, i) => (
        <g key={`m${i}`}>
          <circle cx={sx(m.wert)} cy={y} r={4.5} className="tz-punkt" />
          {m.label && (
            <text x={sx(m.wert)} y={y + 34} className="tz-text" textAnchor="middle">
              {m.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** Diagramm (balken, kreis, zeitstrahl, ablauf, zahlenstrahl); werteZeigen = false: Balken ohne Zahlen, mit Skala */
export function Diagramm({ d, werteZeigen }: { d: DiagrammZeichnung; werteZeigen?: boolean }) {
  if (d.art === "balken") return <Balken d={d} werteZeigen={werteZeigen} />;
  if (d.art === "kreis") return <Kreis d={d} />;
  if (d.art === "zahlenstrahl") return <Zahlenstrahl d={d} />;
  if (d.art === "zeitstrahl")
    return (
      <ol className="tz-zeit">
        {d.ereignisse.map((e, i) => (
          <li key={i}>
            <b>{e.zeit}</b>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    );
  return (
    <ol className="tz-ablauf">
      {d.schritte.map((s, i) => (
        <li key={i}>
          <em>{i + 1}</em>
          {s}
        </li>
      ))}
    </ol>
  );
}

