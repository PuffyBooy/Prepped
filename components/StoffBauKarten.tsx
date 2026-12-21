import Link from "next/link";
import type { StoffBauEintrag, VorschlagAnzeige } from "@/lib/stoff-bau";
import { datumMitZeit } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import type { Sprache } from "@/lib/sprache";
import { datumIn } from "@/app/[fach]/texte";
import { STOFF_TEXTE } from "./StoffTexte";
import { meldung } from "@/lib/texte/meldungen";
import { dollarText } from "@/lib/dollar-text";
import Kaestchen from "@/components/wow/Kaestchen";
import "@/components/wow/tutor.css";
import { BauChat, BauEntscheiden, NeuLaden, ThemaKnoepfe, type ChatAktion, type EntscheidenAktion, type KursWahl, type ThemaAktion } from "./StoffHochladen";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type T = (typeof STOFF_TEXTE)["de"];

function seitenStand(s: { status?: string; seiteId: number | null; hinweis?: string }, t: T) {
  if (s.status === "fehler") return t.seiteFehler(s.hinweis);
  if (s.status === "laeuft") return t.seiteLaeuft;
  if (s.status === "wartet") return t.seiteWartet;
  if (s.status === "verworfen") return t.seiteVerworfen;
  if (s.status === "uebernommen" || s.seiteId) return t.seiteFertig;
  return s.status;
}

/** Der aktuelle Vorschlag der KI im Gespräch: je Thema Titel, Fach (bzw. „neues Fach: X“), Datum, Seiten-Arten */
function Vorschlag({ v, sprache }: { v: VorschlagAnzeige | null; sprache: Sprache }) {
  const tx = STOFF_TEXTE[sprache];
  return (
    <div className="bau-vorschlag stapel">
      <h3>{tx.vorschlag}</h3>
      {!v || v.themen.length === 0 ? (
        <p className="leise klein">{tx.nochKeinVorschlag}</p>
      ) : (
        <>
          {v.themen.map((t, i) => (
            <div key={i} className="bau-vorschlag-thema">
              <p className="bau-thema-kopf">
                <b>{t.titel}</b> <span className="abzeichen grau">{t.neu ? tx.neuesThema : tx.kommtDazu}</span>
                {t.fachNeu && <span className="abzeichen lime">{tx.neuesFach}</span>}
              </p>
              <p className="leise klein">
                {t.fachName}
                {t.datum ? ` · ${datumIn(sprache, t.datum)}` : ""}
              </p>
              {t.beschreibung && <p className="klein">{t.beschreibung}</p>}
              {t.seitenArten.length > 0 && <p className="klein">{tx.seiten(t.seitenArten.join(", "))}</p>}
              {t.dateiNamen.length > 0 && <p className="leise klein bau-dateien">{tx.dateienListe(t.dateiNamen.join(", "))}</p>}
            </div>
          ))}
          {v.wuensche && <p className="klein">{tx.wuensche(v.wuensche)}</p>}
          {v.hinweis && <p className="klein">💬 {v.hinweis}</p>}
          {v.bereit && <p className="leise klein">{tx.keineFragen}</p>}
        </>
      )}
    </div>
  );
}

/**
 * Die Stapel („Zuletzt“) mit jedem Thema einzeln: Fach, neu/kommt dazu, Datum, Prüfung, Dateien, Seiten mit Stand
 * und den Knöpfen Freigeben/Verwerfen/Nochmal. Gleich für Admin und Lehrkraft; die Aktionen kommen als Props.
 * Etappe 4 (gruppe): Schüler-Upload in einer Gruppe – „Für die Gruppe freigeben“, Seiten öffnen die Vorschau der Gruppe
 * (seitenLink), keine Kosten.
 * Selbst bauen (selbst, /hochladen): Stapel „nur für mich“ und in Lerngruppen gemischt – freigegeben wird von selbst, die
 * Knöpfe bleiben nur für Themen, bei denen das nicht ging (z. B. keine Seite gebaut). Keine Kosten.
 */
export default async function StoffBauKarten({
  liste,
  themaAktion,
  entscheiden,
  chatAktion,
  kurse,
  nochmalPlus,
  gruppe = false,
  selbst = false,
  seitenLink = "/unterricht/stoff/seite/",
}: {
  liste: StoffBauEintrag[];
  themaAktion: ThemaAktion;
  entscheiden: EntscheidenAktion;
  /** Gespräch vor dem Bauen: antworten, „Jetzt bauen“, abbrechen */
  chatAktion: ChatAktion;
  /** nur Lehrkraft: Kurse für die Auswahl beim Freigeben */
  kurse?: KursWahl[];
  /** Etappe 3: „Nochmal mit Hinweis“ ist Plus (frei = darf die Person, titel = Abzeichen) */
  nochmalPlus?: { frei: boolean; titel: string | null };
  /** Etappe 4: Stapel eines Schüler-Uploads in einer Gruppe */
  gruppe?: boolean;
  /** Selbst bauen: Stapel von /hochladen */
  selbst?: boolean;
  /** wohin eine gebaute Seite führt (davor kommt die Seiten-id) */
  seitenLink?: string;
}) {
  if (liste.length === 0) return null;
  const sprache = await spracheAktuell();
  const tx = STOFF_TEXTE[sprache];
  const laeuft = liste.some((b) => b.status === "plant" || b.status === "baut" || b.status === "denkt");
  return (
    <section className="stapel" style={{ gap: 12 }}>
      {laeuft && <NeuLaden />}
      <h2>{tx.zuletzt}</h2>
      {liste.map((b) => {
        const themen = b.plan?.themen ?? [];
        const offen = themen.filter((t) => (t.status ?? "entwurf") === "entwurf");
        const faecherImStapel = [...new Set(themen.map((t) => t.fachName || t.fach).filter(Boolean))];
        const zielText = selbst ? (b.klasseId ? tx.fuerGruppe : tx.fuerMich) : gruppe ? tx.fuerGruppe : undefined;
        const alleText = selbst ? (b.klasseId ? tx.alleFuerGruppe : tx.alleFuerMich) : gruppe ? tx.alleFuerGruppe : undefined;
        // „Nur für mich“: fertige Themen werden von selbst freigegeben (lib/stoff-bau.ts autoFreigabe) – kein Knopf dafür
        const autoIch = Boolean(selbst) && !b.klasseId;
        const kopf = b.fach ? (themen.find((t) => t.fach === b.fach)?.fachName ?? b.fach) : faecherImStapel.length ? faecherImStapel.join(", ") : tx.fachErkennt;
        return (
          <article key={b.id} className={`panel stapel bau-karte${b.status === "fertig" ? " fertig" : ""}`} style={{ gap: 10 }}>
            <div className="reihe bau-kopf">
              <b>
                {kopf}
                {b.stufe ? ` · ${tx.stufe(b.stufe)}` : ""}
                {b.wofuer ? tx.fuer(b.wofuer) : ""}
              </b>
              <span className="reihe" style={{ gap: 6 }}>
                {selbst && (
                  <span className="abzeichen grau" data-ziel={b.klasseId ? "gruppe" : "ich"} title={b.klasseId ? tx.sichtbarGruppe : tx.sichtbarIch}>
                    {b.klasseId ? tx.zielGruppe : tx.zielIch}
                  </span>
                )}
                {/* Idee 3/9: solange die KI liest, plant oder baut, denkt das Kästchen neben dem Stand (nur mit Wow-Momenten) */}
                {(b.status === "plant" || b.status === "baut" || b.status === "denkt") && <Kaestchen zustand="denkt" groesse={26} className="nur-wow" />}
                <span className={`abzeichen${b.status === "fertig" ? " lime" : b.status === "fehler" ? " warn" : " grau"}`}>{tx.status[b.status] ?? b.status}</span>
              </span>
            </div>
            <p className="leise klein">
              {datumMitZeit(b.erstelltAm)} · {tx.dateien(b.dateien)}
              {themen.length > 0 && tx.themen(themen.length)}
            </p>
            {b.fehler && (
              <p className="meldung fehler klein">
                {meldung(b.fehler, sprache)}
                <KiZustimmenLink text={b.fehler} />
              </p>
            )}
            {(b.status === "denkt" || b.status === "klaert") && (
              <BauChat
                id={b.id}
                status={b.status}
                chat={b.chat}
                darfAntworten={b.darfAntworten}
                hatVorschlag={Boolean(b.vorschlag?.themen.length)}
                vorschlag={<Vorschlag v={b.vorschlag} sprache={sprache} />}
                aktion={chatAktion}
              />
            )}
            {b.chat.length > 0 && b.status !== "denkt" && b.status !== "klaert" && (
              <details className="bau-chat-rueckblick klein">
                <summary>{tx.gespraech}</summary>
                {b.chat.map((n, i) => (
                  <p key={i}>
                    <b>{n.von === "ki" ? tx.ki : tx.du}:</b> {n.text}
                    {n.fragen?.length ? ` (${n.fragen.join(" ")})` : ""}
                  </p>
                ))}
              </details>
            )}
            {selbst && <p className="leise klein">{b.klasseId ? tx.sichtbarGruppe : `${tx.sichtbarIch}${b.status === "denkt" || b.status === "klaert" || b.status === "plant" || b.status === "baut" ? ` ${tx.autoFreigabeIch}` : ""}`}</p>}
            {b.plan?.hinweis && <p className="klein">💬 {b.plan.hinweis}</p>}
            {themen.map((t) => {
              const status = t.status ?? "entwurf";
              const bereit = b.status !== "plant" && t.seiten.every((s) => s.status !== "wartet" && s.status !== "laeuft");
              const passende = kurse?.filter((k) => k.fach === t.fach) ?? [];
              const vorauswahl = t.kursId ?? (passende.length === 1 ? passende[0].id : null);
              return (
                <div key={t.themaId} className="bau-thema" data-thema={t.themaId} data-status={status}>
                  <p className="bau-thema-kopf">
                    <b>{t.titel}</b> <span className="abzeichen grau">{t.neu ? tx.neuesThema : tx.kommtDazu}</span>
                    {t.fachNeu && <span className="abzeichen lime">{tx.neuesFach}</span>}
                    {status === "freigegeben" && <span className="abzeichen gruen">{selbst ? (b.klasseId ? tx.freigegebenGruppe : tx.freigegebenIch) : tx.freigegeben}</span>}
                    {status === "verworfen" && <span className="abzeichen warn">{tx.verworfen}</span>}
                  </p>
                  <p className="leise klein">
                    {t.fachName || t.fach}
                    {t.datum ? ` · ${datumIn(sprache, t.datum)}` : ""}
                    {t.pruefungText ? tx.fuer(t.pruefungText) : ""}
                  </p>
                  {t.dateiNamen?.length > 0 && <p className="leise klein bau-dateien">{tx.dateienListe(t.dateiNamen.join(", "))}</p>}
                  <ul className="einfach-liste klein">
                    {t.seiten.map((s, i) => (
                      <li key={i}>
                        {s.seiteId && status !== "verworfen" ? <Link href={`${seitenLink}${s.seiteId}`}>{s.titel}</Link> : <span>{s.titel}</span>}{" "}
                        <span className="leise">· {seitenStand(s, tx)}</span>
                      </li>
                    ))}
                  </ul>
                  {status === "entwurf" && b.status !== "plant" && (
                    <ThemaKnoepfe
                      bauId={b.id}
                      themaId={t.themaId}
                      aktion={themaAktion}
                      bereit={bereit}
                      kurse={kurse}
                      kursVorauswahl={vorauswahl}
                      nochmalPlus={nochmalPlus}
                      freigebenText={zielText}
                      ohneFreigeben={autoIch}
                    />
                  )}
                </div>
              );
            })}
            {(offen.length > 0 || b.status === "fehler") && b.status !== "plant" && (
              <BauEntscheiden id={b.id} fertig={b.status === "fertig" && offen.length > 0 && !autoIch} aktion={entscheiden} freigebenText={alleText} />
            )}
            {!gruppe && !selbst && <p className="bau-kosten leise klein">{tx.kosten(dollarText(b.kostenMikro ?? 0))}</p>}
          </article>
        );
      })}
    </section>
  );
}
