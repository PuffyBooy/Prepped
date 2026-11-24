import type { Metadata } from "next";
import { adminPflicht } from "@/lib/session";
import { serverStatusLesen } from "@/lib/system";
import { updateAuftraege, updateModusLesen } from "@/lib/updates";
import { datumMitZeit } from "@/lib/zeit";
import { Aktualisieren, JetztKnopf, ModusWahl, TestsystemKnoepfe, ZurueckKnopf } from "./UpdateKnoepfe";

export const metadata: Metadata = { title: "Updates" };

/** Admin → Einstellungen → Updates: Version, neue Änderungen, Update auf Knopfdruck, Rückweg, Testsystem */
export default async function UpdatesSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [s, modus, auftrag] = await Promise.all([serverStatusLesen(), updateModusLesen(), updateAuftraege()]);
  const neu = s?.updateNeu ?? [];
  const t = s?.testsystem ?? null;
  const testLaeuft = Boolean(t?.laeuft);
  const testStartet = t?.zustand === "startet";
  // nach „Zurück“ ist die aufgehobene Version die neuere – derselbe Knopf bringt sie wieder
  const wieder = s?.updateOk === "1" && (s.updateText ?? "").startsWith("Zurück");
  const aktiv = Boolean(auftrag.laeuft || auftrag.jetzt || auftrag.zurueck || auftrag.test || testStartet);

  return (
    <>
      <Aktualisieren aktiv={aktiv} />
      <section className="panel stapel">
        <h2>Updates</h2>
        {!s ? (
          <p className="meldung fehler klein">
            Der Server meldet sich nicht. Updates laufen über das automatische Update – einmal am Server{" "}
            <span className="mono">sudo bash scripts/auto-update-einrichten.sh</span> ausführen (siehe README).
          </p>
        ) : (
          <>
            <p className="klein">
              Jetzt läuft:{" "}
              {s.version ? (
                <b className="mono">{s.version}</b>
              ) : (
                <>
                  <b className="mono">{s.commit}</b> {s.commitText && <span>– {s.commitText}</span>}
                  {s.commitZeit && <span className="leise"> ({datumMitZeit(s.commitZeit)})</span>}
                </>
              )}
            </p>
            {auftrag.laeuft && <p className="meldung klein">Ein Update läuft gerade (seit {datumMitZeit(auftrag.laeuft)}). Die Seite bleibt erreichbar.</p>}
            {s.updateZeit && (
              <p className={`meldung ${s.updateOk === "1" ? "ok" : "fehler"} klein`} id="letztes-update">
                Letztes Update {datumMitZeit(s.updateZeit)}
                {s.updateDauer ? ` (${Math.round(Number(s.updateDauer) / 60) || "<1"} min)` : ""}: {s.updateText}
              </p>
            )}
            {s.updateFehler && <p className="meldung fehler klein">Das letzte automatische Update ist fehlgeschlagen ({s.updateFehler}) – die bisherige Version läuft weiter.</p>}
          </>
        )}
        <p className="leise klein">
          Bei jedem Update sichert der Server zuerst die Datenbank, baut die neue Version und startet sie neben der alten. Erst wenn sie antwortet, wird
          umgeschaltet – Besucher merken nichts. Die vorige Version bleibt für den Rückweg aufgehoben.
        </p>
        <h3>Wann?</h3>
        <ModusWahl modus={modus} />
      </section>

      {s && (
        <section className="panel stapel" id="neu">
          <h2>Neue Version</h2>
          {neu.length === 0 ? (
            <p className="leise klein">Alles aktuell – auf GitHub gibt es nichts Neues.</p>
          ) : (
            <>
              <p className="klein">
                {neu.length === 1 ? "1 Änderung" : `${neu.length} Änderungen`} auf GitHub, noch nicht eingespielt
                {modus === "auto" ? " (kommen in den nächsten Minuten von selbst)" : ""}:
              </p>
              <ul className="klein stapel" style={{ gap: 2 }}>
                {neu.map((c) => (
                  <li key={c.hash}>
                    <span className="mono leise">{c.hash}</span> {c.text} <span className="leise">· {datumMitZeit(c.zeit)}</span>
                  </li>
                ))}
              </ul>
              <JetztKnopf angefordert={Boolean(auftrag.jetzt)} />
            </>
          )}
          {s.vorherBild && (
            <>
              <h3>{wieder ? "Wieder vor" : "Zurück"}</h3>
              <p className="leise klein">
                {wieder
                  ? `Gerade läuft wieder die ältere Version. Mit einem Klick kommt die neuere${s.vorher ? ` (${s.vorher})` : ""} zurück.`
                  : `Macht die neue Version Probleme, läuft mit einem Klick wieder die vorige${s.vorher ? ` (${s.vorher})` : ""}.`}{" "}
                Die Daten bleiben, wie sie sind.
              </p>
              <ZurueckKnopf vorher={s.vorher ?? ""} wieder={wieder} angefordert={Boolean(auftrag.zurueck)} />
            </>
          )}
        </section>
      )}

      {s && (
        <section className="panel stapel" id="testsystem">
          <h2>Testsystem</h2>
          <p className="leise klein">
            Eine zweite, abgeschottete Kopie von Prepped zum gefahrlosen Ausprobieren – mit der jetzigen oder der neuen Version. Die Daten werden kopiert und
            entschärft: Schülerinnen und Schüler heißen „Person 1042“ (ohne E-Mail und Passwort, ansehen über „Als Nutzer ansehen“), Chats, Abgaben,
            Mitschriften und Protokolle fehlen, KI und Mail sind aus. Admin und Lehrkräfte melden sich wie gewohnt an. Braucht zusätzlich ca. 400 MB
            Arbeitsspeicher, solange es läuft.
          </p>
          {t && t.zustand !== "aus" && (
            <p className={`meldung ${t.zustand === "fehler" ? "fehler" : t.laeuft ? "ok" : ""} klein`} id="testsystem-zustand">
              {t.laeuft ? (
                <>
                  Läuft{t.version ? ` mit ${t.version}` : ""}: <a href={t.adresse}>{t.adresse}</a> · {t.text}
                </>
              ) : (
                <>
                  {t.zustand === "startet" ? "Startet: " : ""}
                  {t.text}
                </>
              )}
            </p>
          )}
          <TestsystemKnoepfe laeuft={testLaeuft} neuMoeglich={neu.length > 0} angefordert={auftrag.test?.was ?? null} />
          <p className="leise klein">
            Erreichbar unter <span className="mono">test.</span>deiner Domain (dafür einen DNS-Eintrag auf diesen Server anlegen). Mit nginx einmalig am
            Server: <span className="mono">sudo bash scripts/nginx-einrichten.sh --test</span>. Mit dem mitgelieferten Caddy geht es von selbst.
          </p>
        </section>
      )}
    </>
  );
}
