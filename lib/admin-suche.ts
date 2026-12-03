import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { ADMIN_BEREICHE } from "@/lib/admin-menue";
import { faecherLesen } from "@/lib/inhalte";
import { kurzIdAnzeigen, kurzIdLesen, type KurzIdArt } from "@/lib/kurz-id";
import { nutzerSuchen } from "@/lib/nutzer-suche";
import { schulIdsSuchen, STATUS_TEXT, type SchulStatus } from "@/lib/schulen";
import { normal, suchbegriffe } from "@/lib/suche";

/**
 * Etappe 3c: globale Suche im Admin (Suchfeld oben auf jeder Admin-Seite, /api/admin/suche, /admin/suche, Strg+K).
 * Gruppen: Personen, Schulen, Klassen & Gruppen, Kurse, Themen, Admin-Seiten – je höchstens `grenze` Treffer.
 * Nur für den Admin (die Aufrufer prüfen das). Demo-Accounts und Demo-Klassen/-Kurse kommen nie vor.
 * Mehrere Wörter: jedes Wort muss irgendwo vorkommen („anna 9a“ geht nicht über Gruppen hinweg, „anna alb“ schon).
 * Eingaben werden für ilike maskiert (\ % _), jede Abfrage hat ein Limit.
 * Etappe 8: Kurz-IDs – P-… findet Personen, G-… Gruppen und Klassen, S-… Schulen (Groß/klein egal, auch ohne Vorsatz).
 */

export type SuchAktion = { text: string; href: string };
export type SuchEintrag = { titel: string; unter: string; href: string; aktionen?: SuchAktion[] };
export type SuchGruppe = { id: "personen" | "schulen" | "klassen" | "kurse" | "themen" | "seiten"; name: string; eintraege: SuchEintrag[] };

const ROLLE: Record<string, string> = { mitglied: "Schüler:in", lehrkraft: "Lehrkraft", admin: "Admin" };

/** Wörter der Eingabe (höchstens 4, je höchstens 40 Zeichen) */
function woerterAus(q: string) {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((w) => w.slice(0, 40));
}
/** ilike-Muster „%wort%“ mit maskierten Sonderzeichen */
const muster = (w: string) => `%${w.replace(/[\\%_]/g, (z) => `\\${z}`)}%`;
/** jedes Wort muss in einer der Spalten vorkommen */
const jedesWort = (woerter: string[], spalten: (w: string) => SQL) => sql.join(woerter.map((w) => sql`(${spalten(w)})`), sql` and `);
/** Kurz-ID aus der Eingabe, wenn sie zu dieser Art passt (ohne Vorsatz passt jede) */
function kurzFuer(q: string, art: KurzIdArt): string | null {
  const k = kurzIdLesen(q);
  return k && (!k.art || k.art === art) ? k.id : null;
}
/** Wörter oder (falls die Eingabe eine passende Kurz-ID ist) genau diese ID */
const oderKurz = (woerterBed: SQL, spalte: SQL, kurz: string | null) => (kurz ? sql`(${spalte} = ${kurz} or (${woerterBed}))` : woerterBed);

async function personen(q: string, grenze: number): Promise<SuchEintrag[]> {
  const treffer = await nutzerSuchen(q, "alle", [], { mitEmail: true, grenze, auchGesperrte: true });
  return treffer.map((t) => ({
    titel: t.name,
    unter: [ROLLE[t.rolle] ?? t.rolle, t.benutzername && `@${t.benutzername}`, `#${t.nummer}`, kurzIdAnzeigen("P", t.kurzId), t.email, t.klassen.join(", "), t.gesperrt && "gesperrt"]
      .filter(Boolean)
      .join(" · "),
    href: `/admin/nutzer/${t.kurzId.toLowerCase()}`,
    aktionen: [{ text: "Protokoll", href: `/admin/protokoll?person=${encodeURIComponent(t.id)}` }],
  }));
}

/** Schulen über die Schulsuche (lib/schulsuche.ts: Akzente, Adresse, Tippfehler egal), dazu die genaue Kurz-ID */
async function schulen(q: string, grenze: number, kurz: string | null): Promise<SuchEintrag[]> {
  const ids = await schulIdsSuchen(q, Math.max(grenze * 3, 20));
  if (!ids.length && !kurz) return [];
  const feld = `{${ids.join(",")}}`; // nur ganze Zahlen – als ein Parameter (Postgres-Array)
  const bed = kurz ? sql`(s.kurz_id = ${kurz} or s.id = any(${feld}::int[]))` : sql`s.id = any(${feld}::int[])`;
  const reihe = sql`array_position(${feld}::int[], s.id)`;
  // benutzte Schulen (mit Mitgliedern oder nicht mehr nur aus dem Verzeichnis) zuerst, dann die übrigen aus dem Verzeichnis
  const r = await db.execute<{ id: number; name: string; ort: string; plz: string; skz: string | null; kurz_id: string; status: string; offiziell: boolean; mitglieder: number; benutzt: boolean }>(sql`
    select s.id, s.name, s.ort, s.plz, s.skz, s.kurz_id, s.status, s.offiziell,
      (select count(*)::int from schul_mitglied m join "user" u on u.id = m.user_id where m.schule_id = s.id and u.demo_welt is null) as mitglieder,
      (s.status <> 'verzeichnis' or exists (select 1 from schul_mitglied m where m.schule_id = s.id)) as benutzt
    from schule s
    where ${bed}
    order by benutzt desc, s.offiziell desc, s.aufgelassen_am is not null, ${reihe} nulls first, s.name
    limit ${grenze}`);
  return r.rows.map((s) => ({
    titel: s.name,
    unter: [
      [s.plz, s.ort].filter(Boolean).join(" "),
      s.skz && `SKZ ${s.skz}`,
      kurzIdAnzeigen("S", s.kurz_id),
      STATUS_TEXT[s.status as SchulStatus] ?? s.status,
      s.benutzt && `${s.mitglieder} ${s.mitglieder === 1 ? "Mitglied" : "Mitglieder"}`,
    ]
      .filter(Boolean)
      .join(" · "),
    href: `/admin/schulen/${s.id}`,
    aktionen: s.benutzt ? [{ text: "Protokoll", href: `/admin/protokoll?schule=${s.id}` }] : undefined,
  }));
}

async function klassen(woerter: string[], grenze: number, kurz: string | null): Promise<SuchEintrag[]> {
  const bed = oderKurz(
    jedesWort(woerter, (w) => sql`k.name ilike ${muster(w)} or s.name ilike ${muster(w)} or k.code = ${w.toUpperCase()} or k.code = ${w}`),
    sql`k.kurz_id`,
    kurz,
  );
  const r = await db.execute<{ id: number; name: string; art: string; stufe: number | null; schule: string | null; kurz_id: string; mitglieder: number }>(sql`
    select k.id, k.name, k.art, k.stufe, s.name as schule, k.kurz_id,
      (select count(*)::int from klassen_mitglied km where km.klasse_id = k.id) as mitglieder
    from klasse k left join schule s on s.id = k.schule_id
    where k.demo_welt is null and ${bed}
    order by (k.art = 'klasse') desc, k.name
    limit ${grenze}`);
  return r.rows.map((k) => ({
    titel: k.name,
    unter: [k.art === "gruppe" ? "Gruppe" : k.stufe ? `Klasse · ${k.stufe}. Stufe` : "Klasse", kurzIdAnzeigen("G", k.kurz_id), k.schule, `${k.mitglieder} ${k.mitglieder === 1 ? "Mitglied" : "Mitglieder"}`]
      .filter(Boolean)
      .join(" · "),
    href: `/admin/klassen/${k.id}`,
  }));
}

async function kurse(woerter: string[], grenze: number, fachName: Map<string, string>): Promise<SuchEintrag[]> {
  // Fach-Namen stehen nicht in der Datenbank: Wörter, die zu einem Fach passen, auf dessen Kürzel abbilden
  const fachZu = (w: string) => [...fachName].filter(([slug, name]) => normal(name).includes(normal(w)) || slug.includes(w)).map(([slug]) => slug);
  const bed = jedesWort(woerter, (w) => {
    const slugs = fachZu(w);
    return sql`ku.name ilike ${muster(w)} or exists (select 1 from kurs_klasse kk join klasse kl on kl.id = kk.klasse_id where kk.kurs_id = ku.id and kl.name ilike ${muster(w)})${
      slugs.length ? sql` or ku.fach in (${sql.join(slugs.map((s) => sql`${s}`), sql`, `)})` : sql``
    }`;
  });
  const r = await db.execute<{ id: number; name: string; fach: string; klassen: string | null; lehrkraefte: string | null; schule: string | null }>(sql`
    select ku.id, ku.name, ku.fach, s.name as schule,
      (select string_agg(kl.name, ', ' order by kl.name) from kurs_klasse kk join klasse kl on kl.id = kk.klasse_id where kk.kurs_id = ku.id) as klassen,
      (select string_agg(coalesce(nullif(trim(coalesce(u.vorname, '') || ' ' || coalesce(u.nachname, '')), ''), u.username, u.name), ', ')
        from kurs_lehrkraft kl join "user" u on u.id = kl.user_id where kl.kurs_id = ku.id) as lehrkraefte
    from kurs ku left join schule s on s.id = ku.schule_id
    where ku.demo_welt is null and ${bed}
    order by ku.fach, ku.id
    limit ${grenze}`);
  return r.rows.map((k) => {
    const fach = fachName.get(k.fach) ?? k.fach;
    return {
      titel: k.name || [fach, k.klassen].filter(Boolean).join(" "),
      unter: ["Kurs", k.name ? fach : null, k.name ? k.klassen : null, k.lehrkraefte, k.schule].filter(Boolean).join(" · "),
      href: `/admin/kurse/${k.id}`,
    };
  });
}

/** Fächer und Themen (aus lib/inhalte.ts, auch unsichtbare) – Vergleich ohne Umlaute/Groß-Klein wie in lib/suche.ts */
function themen(q: string, grenze: number, faecher: Awaited<ReturnType<typeof faecherLesen>>): SuchEintrag[] {
  const begriffe = suchbegriffe(q);
  if (!begriffe.length) return [];
  const passt = (t: string) => {
    const n = normal(t);
    return begriffe.every((b) => n.includes(b));
  };
  const aus: SuchEintrag[] = [];
  for (const f of faecher) {
    if (passt(f.name)) aus.push({ titel: f.name, unter: `Fach · ${f.themen.length} Themen`, href: `/admin/faecher/${f.slug}`, aktionen: [{ text: "Ansehen", href: `/${f.slug}` }] });
    for (const t of f.themen) {
      if (passt(`${t.titel} ${f.name}`)) {
        aus.push({ titel: t.titel, unter: `Thema · ${f.name}`, href: `/${f.slug}/${t.slug}`, aktionen: [{ text: "Fach im Admin", href: `/admin/faecher/${f.slug}` }] });
      }
    }
  }
  return aus.slice(0, grenze);
}

/** Admin-Seiten aus dem Menü (lib/admin-menue.ts) */
function seiten(q: string, grenze: number): SuchEintrag[] {
  const begriffe = suchbegriffe(q);
  if (!begriffe.length) return [];
  const aus: SuchEintrag[] = [];
  const gesehen = new Set<string>();
  for (const b of ADMIN_BEREICHE) {
    for (const s of b.seiten) {
      if (gesehen.has(s.href)) continue;
      const n = normal(`${s.name} ${b.name}`);
      if (begriffe.every((x) => n.includes(x))) {
        gesehen.add(s.href);
        aus.push({ titel: s.name, unter: s.name === b.name ? "Admin" : `Admin → ${b.name}`, href: s.href });
      }
    }
  }
  return aus.slice(0, grenze);
}

/** Alle Gruppen (leere fallen weg). Unter 2 Zeichen (außer #Nummer) gibt es nichts. */
export async function adminSuchen(eingabe: string, grenze = 8): Promise<SuchGruppe[]> {
  const q = eingabe.trim().slice(0, 80);
  const nurNummer = /^#\d{1,9}$/.test(q);
  if (q.length < 2 && !nurNummer) return [];
  const woerter = woerterAus(q);
  const g = Math.max(1, Math.min(50, grenze));
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const [p, s, k, ku] = await Promise.all([
    personen(q, g),
    nurNummer ? Promise.resolve([]) : schulen(q, g, kurzFuer(q, "S")),
    nurNummer ? Promise.resolve([]) : klassen(woerter, g, kurzFuer(q, "G")),
    nurNummer ? Promise.resolve([]) : kurse(woerter, g, fachName),
  ]);
  const gruppen: SuchGruppe[] = [
    { id: "personen", name: "Personen", eintraege: p },
    { id: "schulen", name: "Schulen", eintraege: s },
    { id: "klassen", name: "Klassen & Gruppen", eintraege: k },
    { id: "kurse", name: "Kurse", eintraege: ku },
    { id: "themen", name: "Fächer & Themen", eintraege: nurNummer ? [] : themen(q, g, faecher) },
    { id: "seiten", name: "Admin-Seiten", eintraege: nurNummer ? [] : seiten(q, g) },
  ];
  return gruppen.filter((x) => x.eintraege.length > 0);
}
