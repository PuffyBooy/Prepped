import type { Metadata } from "next";
import { adminPflicht } from "@/lib/session";
import { serverStatusLesen } from "@/lib/system";
import { updateAuftraege, updateModusLesen } from "@/lib/updates";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn } from "../system/datum";
import { Aktualisieren, JetztKnopf, ModusWahl, TestsystemKnoepfe, ZurueckKnopf } from "./UpdateKnoepfe";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Admin → Server → Updates: Version, neue Änderungen, Update auf Knopfdruck, Rückweg, Testsystem */
export default async function UpdatesSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const datumMitZeit = (d: Parameters<typeof datumMitZeitIn>[0]) => datumMitZeitIn(d, sprache);
  const [s, modus, auftrag] = await Promise.all([serverStatusLesen(), updateModusLesen(), updateAuftraege()]);
  const neu = s?.updateNeu ?? [];
  const t = s?.testsystem ?? null;
  const testLaeuft = Boolean(t?.laeuft);
  const testStartet = t?.zustand === "startet";
  // nach „Zurück“ ist die aufgehobene Version die neuere – derselbe Knopf bringt sie wieder
  const wieder = s?.updateOk === "1" && (s.updateText ?? "").startsWith("Zurück");
  const aktiv = Boolean(auftrag.laeuft || auftrag.jetzt || auftrag.zurueck || auftrag.test || testStartet || t?.nachziehenArt === "baut");

  return (
    <>
      <Aktualisieren aktiv={aktiv} />
      <section className="panel stapel">
        <h2>{tx.titel}</h2>
        {!s ? (
          <p className="meldung fehler klein">
            {tx.serverStill1} <span className="mono">sudo bash scripts/auto-update-einrichten.sh</span> {tx.serverStill2}
          </p>
        ) : (
          <>
            <p className="klein">
              {tx.jetztLaeuft}{" "}
              {s.version ? (
                <b className="mono">{s.version}</b>
              ) : (
                <>
                  <b className="mono">{s.commit}</b> {s.commitText && <span>– {s.commitText}</span>}
                  {s.commitZeit && <span className="leise"> ({datumMitZeit(s.commitZeit)})</span>}
                </>
              )}
            </p>
            {auftrag.laeuft && <p className="meldung klein">{tx.laeuftGerade(datumMitZeit(auftrag.laeuft))}</p>}
            {s.updateZeit && (
              <p className={`meldung ${s.updateOk === "1" ? "ok" : "fehler"} klein`} id="letztes-update">
                {tx.letztesUpdate(datumMitZeit(s.updateZeit))}
                {s.updateDauer ? ` (${Math.round(Number(s.updateDauer) / 60) || "<1"} min)` : ""}: {s.updateText}
              </p>
            )}
            {s.updateFehler && <p className="meldung fehler klein">{tx.updateFehler(s.updateFehler)}</p>}
            {s.updateWartet && neu.length > 0 && (
              <p className={`meldung ${s.updateWartetArt === "rot" ? "fehler" : ""} klein`} id="update-wartet">
                {s.updateWartet}
              </p>
            )}
          </>
        )}
        <p className="leise klein">{tx.hilfe}</p>
        <h3>{tx.wann}</h3>
        <ModusWahl modus={modus} />
      </section>

      {s && (
        <section className="panel stapel" id="neu">
          <h2>{tx.neueVersion}</h2>
          {neu.length === 0 ? (
            <p className="leise klein">{tx.allesAktuell}</p>
          ) : (
            <>
              <p className="klein">
                {tx.aenderungen(neu.length)}
                {modus === "auto" ? tx.vonSelbst : ""}:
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
              <h3>{wieder ? tx.wiederVor : tx.zurueck}</h3>
              <p className="leise klein">
                {wieder ? tx.wiederText(s.vorher ?? "") : tx.zurueckText(s.vorher ?? "")} {tx.datenBleiben}
              </p>
              <ZurueckKnopf vorher={s.vorher ?? ""} wieder={wieder} angefordert={Boolean(auftrag.zurueck)} />
            </>
          )}
        </section>
      )}

      {s && (
        <section className="panel stapel" id="testsystem">
          <h2>{tx.testsystem}</h2>
          <p className="leise klein">{tx.testHilfe}</p>
          {t?.zweig && t.zustand !== "aus" && (
            <p className="klein">
              {tx.folgtZweig} <b className="mono">{t.zweig}</b>
              {t.commit ? (
                <>
                  {" "}
                  {tx.stand} <span className="mono">{t.commit}</span>)
                </>
              ) : null}{" "}
              {tx.ziehtNach}
            </p>
          )}
          {t?.zweig && t.nachziehen && (
            <p className={`meldung ${t.nachziehenArt === "fehler" ? "fehler" : ""} klein`} id="testsystem-nachziehen">
              {t.nachziehen}
            </p>
          )}
          {t && t.zustand !== "aus" && (
            <p className={`meldung ${t.zustand === "fehler" ? "fehler" : t.laeuft ? "ok" : ""} klein`} id="testsystem-zustand">
              {t.laeuft ? (
                <>
                  {tx.laeuft(t.version ?? null)}
                  <a href={t.adresse}>{t.adresse}</a> · {t.text}
                </>
              ) : (
                <>
                  {t.zustand === "startet" ? tx.startet : ""}
                  {t.text}
                </>
              )}
            </p>
          )}
          <TestsystemKnoepfe
            laeuft={testLaeuft}
            neuMoeglich={neu.length > 0}
            angefordert={auftrag.test?.was ?? null}
            testZweig={t?.standardZweig ?? ""}
            folgtZweig={Boolean(t?.zweig && testLaeuft)}
          />
          {t?.standardZweig && (
            <p className="leise klein">
              <b>{tx.testZweig}</b> {tx.testZweig1} <span className="mono">{t.zweig || t.standardZweig}</span> {tx.testZweig2}
            </p>
          )}
          <p className="leise klein">
            {tx.erreichbar1} <span className="mono">test.</span>
            {tx.erreichbar2} <span className="mono">sudo bash scripts/nginx-einrichten.sh --test</span>
            {tx.erreichbar3}
          </p>
        </section>
      )}
    </>
  );
}
