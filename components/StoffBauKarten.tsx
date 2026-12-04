import Link from "next/link";
import type { StoffBauEintrag, VorschlagAnzeige } from "@/lib/stoff-bau";
import { stufeName } from "@/lib/stufen";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import { dollarText } from "@/lib/dollar-text";
import Kaestchen from "@/components/wow/Kaestchen";
import "@/components/wow/tutor.css";
import { BauChat, BauEntscheiden, NeuLaden, ThemaKnoepfe, type ChatAktion, type EntscheidenAktion, type KursWahl, type ThemaAktion } from "./StoffHochladen";

const STAPEL_STATUS: Record<string, string> = {
  denkt: "Die KI liest und denkt …",
  klaert: "Wartet auf deine Antwort",
  plant: "Die KI liest das Material …",
  baut: "Seiten werden gebaut …",
  fertig: "Fertig, bitte ansehen",
  erledigt: "Erledigt",
  uebernommen: "Übernommen",
  verworfen: "Verworfen",
  fehler: "Fehler",
};

function seitenStand(s: { status?: string; seiteId: number | null; hinweis?: string }) {
  if (s.status === "fehler") return `Fehler${s.hinweis ? `: ${s.hinweis}` : ""}`;
  if (s.status === "laeuft") return "wird gebaut …";
  if (s.status === "wartet") return "wartet";
  if (s.status === "verworfen") return "verworfen";
  if (s.status === "uebernommen" || s.seiteId) return "✓ fertig";
  return s.status;
}

/** Der aktuelle Vorschlag der KI im Gespräch: je Thema Titel, Fach (bzw. „neues Fach: X“), Datum, Seiten-Arten */
function Vorschlag({ v }: { v: VorschlagAnzeige | null }) {
  return (
    <div className="bau-vorschlag stapel">
      <h3>Vorschlag</h3>
      {!v || v.themen.length === 0 ? (
        <p className="leise klein">Noch kein Vorschlag – die KI liest gerade das Material.</p>
      ) : (
        <>
          {v.themen.map((t, i) => (
            <div key={i} className="bau-vorschlag-thema">
              <p className="bau-thema-kopf">
                <b>{t.titel}</b> <span className="abzeichen grau">{t.neu ? "neues Thema" : "kommt dazu"}</span>
                {t.fachNeu && <span className="abzeichen lime">neues Fach</span>}
              </p>
              <p className="leise klein">
                {t.fachName}
                {t.datum ? ` · ${datumKurz(t.datum)}` : ""}
              </p>
              {t.beschreibung && <p className="klein">{t.beschreibung}</p>}
              {t.seitenArten.length > 0 && <p className="klein">Seiten: {t.seitenArten.join(", ")}</p>}
              {t.dateiNamen.length > 0 && <p className="leise klein bau-dateien">Dateien: {t.dateiNamen.join(", ")}</p>}
            </div>
          ))}
          {v.wuensche && <p className="klein">Deine Wünsche: {v.wuensche}</p>}
          {v.hinweis && <p className="klein">💬 {v.hinweis}</p>}
          {v.bereit && <p className="leise klein">Die KI hat keine Fragen mehr – du kannst bauen.</p>}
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
 */
export default function StoffBauKarten({
  liste,
  themaAktion,
  entscheiden,
  chatAktion,
  kurse,
  nochmalPlus,
  gruppe = false,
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
  /** wohin eine gebaute Seite führt (davor kommt die Seiten-id) */
  seitenLink?: string;
}) {
  if (liste.length === 0) return null;
  const laeuft = liste.some((b) => b.status === "plant" || b.status === "baut" || b.status === "denkt");
  return (
    <section className="stapel" style={{ gap: 12 }}>
      {laeuft && <NeuLaden />}
      <h2>Zuletzt</h2>
      {liste.map((b) => {
        const themen = b.plan?.themen ?? [];
        const offen = themen.filter((t) => (t.status ?? "entwurf") === "entwurf");
        const faecherImStapel = [...new Set(themen.map((t) => t.fachName || t.fach).filter(Boolean))];
        const kopf = b.fach ? (themen.find((t) => t.fach === b.fach)?.fachName ?? b.fach) : faecherImStapel.length ? faecherImStapel.join(", ") : "Fach erkennt die KI";
        return (
          <article key={b.id} className={`panel stapel bau-karte${b.status === "fertig" ? " fertig" : ""}`} style={{ gap: 10 }}>
            <div className="reihe bau-kopf">
              <b>
                {kopf}
                {b.stufe ? ` · ${stufeName(b.stufe)}` : ""}
                {b.wofuer ? ` · für ${b.wofuer}` : ""}
              </b>
              <span className="reihe" style={{ gap: 6 }}>
                {/* Idee 3/9: solange die KI liest, plant oder baut, denkt das Kästchen neben dem Stand (nur mit Wow-Momenten) */}
                {(b.status === "plant" || b.status === "baut" || b.status === "denkt") && <Kaestchen zustand="denkt" groesse={26} className="nur-wow" />}
                <span className={`abzeichen${b.status === "fertig" ? " lime" : b.status === "fehler" ? " warn" : " grau"}`}>{STAPEL_STATUS[b.status] ?? b.status}</span>
              </span>
            </div>
            <p className="leise klein">
              {datumMitZeit(b.erstelltAm)} · {b.dateien} {b.dateien === 1 ? "Datei" : "Dateien"}
              {themen.length > 0 && ` · ${themen.length} ${themen.length === 1 ? "Thema" : "Themen"}`}
            </p>
            {b.fehler && <p className="meldung fehler klein">{b.fehler}</p>}
            {(b.status === "denkt" || b.status === "klaert") && (
              <BauChat
                id={b.id}
                status={b.status}
                chat={b.chat}
                darfAntworten={b.darfAntworten}
                hatVorschlag={Boolean(b.vorschlag?.themen.length)}
                vorschlag={<Vorschlag v={b.vorschlag} />}
                aktion={chatAktion}
              />
            )}
            {b.chat.length > 0 && b.status !== "denkt" && b.status !== "klaert" && (
              <details className="bau-chat-rueckblick klein">
                <summary>Gespräch mit der KI vor dem Bauen</summary>
                {b.chat.map((n, i) => (
                  <p key={i}>
                    <b>{n.von === "ki" ? "KI" : "Du"}:</b> {n.text}
                    {n.fragen?.length ? ` (${n.fragen.join(" ")})` : ""}
                  </p>
                ))}
              </details>
            )}
            {b.plan?.hinweis && <p className="klein">💬 {b.plan.hinweis}</p>}
            {themen.map((t) => {
              const status = t.status ?? "entwurf";
              const bereit = b.status !== "plant" && t.seiten.every((s) => s.status !== "wartet" && s.status !== "laeuft");
              const passende = kurse?.filter((k) => k.fach === t.fach) ?? [];
              const vorauswahl = t.kursId ?? (passende.length === 1 ? passende[0].id : null);
              return (
                <div key={t.themaId} className="bau-thema" data-thema={t.themaId} data-status={status}>
                  <p className="bau-thema-kopf">
                    <b>{t.titel}</b> <span className="abzeichen grau">{t.neu ? "neues Thema" : "kommt dazu"}</span>
                    {t.fachNeu && <span className="abzeichen lime">neues Fach</span>}
                    {status === "freigegeben" && <span className="abzeichen gruen">freigegeben</span>}
                    {status === "verworfen" && <span className="abzeichen warn">verworfen</span>}
                  </p>
                  <p className="leise klein">
                    {t.fachName || t.fach}
                    {t.datum ? ` · ${datumKurz(t.datum)}` : ""}
                    {t.pruefungText ? ` · für ${t.pruefungText}` : ""}
                  </p>
                  {t.dateiNamen?.length > 0 && <p className="leise klein bau-dateien">Dateien: {t.dateiNamen.join(", ")}</p>}
                  <ul className="einfach-liste klein">
                    {t.seiten.map((s, i) => (
                      <li key={i}>
                        {s.seiteId && status !== "verworfen" ? <Link href={`${seitenLink}${s.seiteId}`}>{s.titel}</Link> : <span>{s.titel}</span>}{" "}
                        <span className="leise">· {seitenStand(s)}</span>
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
                      freigebenText={gruppe ? "Für die Gruppe freigeben" : undefined}
                    />
                  )}
                </div>
              );
            })}
            {(offen.length > 0 || b.status === "fehler") && b.status !== "plant" && (
              <BauEntscheiden id={b.id} fertig={b.status === "fertig" && offen.length > 0} aktion={entscheiden} freigebenText={gruppe ? "Alle für die Gruppe freigeben" : undefined} />
            )}
            {!gruppe && <p className="bau-kosten leise klein">KI-Kosten für diesen Stapel: {dollarText(b.kostenMikro ?? 0)}</p>}
          </article>
        );
      })}
    </section>
  );
}
