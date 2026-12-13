import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import { nutzerPflicht } from "@/lib/session";
import { suchen } from "@/lib/suche";
import { bedeutungSuchen } from "@/lib/bedeutung";
import { faecherLesen } from "@/lib/inhalte";
import { inhaltOptionen } from "@/lib/zugang";
import { schalterAn } from "@/lib/schalter";
import SofortSucheFeld from "@/components/mitdenken/SofortSuche";
import { SucheGemeldet } from "@/components/NutzungPunkt";
import { spracheAktuell } from "@/lib/sprache-server";
import { HEUTE_TEXTE } from "@/app/heute-texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: HEUTE_TEXTE[await spracheAktuell()].suche.titel };
}

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/** Suche über Fächer, Themen, Bereiche, Prüfungen und den Text aller Lernseiten. */
export default async function SuchSeite({ searchParams }: Props) {
  const nutzer = await nutzerPflicht();
  const s = HEUTE_TEXTE[await spracheAktuell()].suche;
  const rohQ = (await searchParams).q;
  const q = (Array.isArray(rohQ) ? rohQ[0] : rohQ ?? "").slice(0, 100).trim();
  const optionen = await inhaltOptionen(nutzer);
  const { begriffe, treffer, textTreffer } = await suchen(q, optionen);
  // nach dem Sinn (lib/bedeutung.ts) – nur Bereiche, die diese Person sehen darf, ohne die schon gefundenen
  const erlaubt = new Set((await faecherLesen(optionen)).flatMap((f) => f.themen.flatMap((t) => t.bereiche.map((b) => `/${f.slug}/${t.slug}/${b.slug}`))));
  const schon = new Set(textTreffer.map((t) => t.href));
  const sinn = q ? (await bedeutungSuchen(q, (h) => erlaubt.has(h)).catch(() => [])).filter((t) => !schon.has(t.href)).slice(0, 6) : [];
  const nichts = begriffe.length > 0 && treffer.length === 0 && textTreffer.length === 0 && sinn.length === 0;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 12 }}>
        <h1>
          <span className="mark">{s.titel}</span>
        </h1>
        {/* Schalter „mitdenken“: Treffer schon beim Tippen (Enter ohne Auswahl sucht wie bisher) */}
        {(await schalterAn("mitdenken", nutzer)) ? (
          <SofortSucheFeld key={q} q={q} />
        ) : (
          <form action="/suche" className="suchform" role="search">
            <input className="eingabe" type="search" name="q" defaultValue={q} placeholder={s.platzhalter} autoFocus aria-label={s.begriff} />
            <button className="knopf" type="submit">
              {s.suchen}
            </button>
          </form>
        )}
        {q && begriffe.length === 0 && <p className="leise">{s.zuKurz}</p>}
      </header>

      {/* Nutzungsmessung: nur Zahl der Wörter und ob etwas gefunden wurde – nie der Suchtext */}
      {begriffe.length > 0 && <SucheGemeldet key={q} bereich="suche" woerter={begriffe.length} treffer={nichts ? 0 : treffer.length + textTreffer.length + sinn.length} />}
      {nichts && <LeerZustand ikon="suche" text={<>{s.nichts(q)}</>} knopf={{ href: "/faecher", text: s.zuFaechern }} />}

      {treffer.length > 0 && (
        <section className="stapel">
          <h2>{s.treffer}</h2>
          <ul className="such-liste">
            {treffer.map((t) => (
              <li key={t.art + t.href}>
                <Link href={t.href} className="such-zeile">
                  <span className="such-art mono">{s.art(t.art)}</span>
                  <span className="such-inhalt">
                    <b>{t.titel}</b>
                    <span className="leise klein">{s.unter(t.unter)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {textTreffer.length > 0 && (
        <section className="stapel">
          <h2>{s.imStoff}</h2>
          <ul className="such-liste">
            {textTreffer.map((t) => (
              <li key={t.href}>
                <Link href={t.href}>
                  <span className="reihe" style={{ gap: 8 }}>
                    <b>{t.titel}</b>
                    <span className="leise klein">{t.unter}</span>
                    <span className="mono klein leise">{t.anzahl}×</span>
                  </span>
                  <span className="ausschnitt">
                    {t.ausschnitt.map((teil, i) => (teil.markiert ? <mark key={i}>{teil.text}</mark> : <span key={i}>{teil.text}</span>))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {sinn.length > 0 && (
        <section className="stapel" id="sinn">
          <h2>{s.sinn}</h2>
          <p className="leise klein">{s.sinnText}</p>
          <ul className="such-liste">
            {sinn.map((t) => (
              <li key={t.href}>
                <Link href={t.href}>
                  <span className="reihe" style={{ gap: 8 }}>
                    <b>{t.titel}</b>
                    <span className="leise klein">{t.unter}</span>
                  </span>
                  <span className="ausschnitt">{t.ausschnitt}…</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
