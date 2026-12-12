import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import SchulFilter from "@/components/SchulFilter";
import SortierKopf from "@/components/SortierKopf";
import { FRIST_TAGE, LERNTAGE, MONATS_GRENZE, PROGRAMM_SORTIERUNG, programmListe, programmSummen, STUFEN } from "@/lib/einladen-programm";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { adminPflicht } from "@/lib/session";
import { sortierungLesen } from "@/lib/sortierung";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn } from "../../texte";
import { TEXTE } from "../texte";
import WertungKnoepfe from "./WertungKnoepfe";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].programmMetaTitel };
}

const PFAD = "/admin/einladungslinks/programm";

/**
 * Etappe 9 · Admin → Personen → Einladungslinks → Einladungs-Programm (lib/einladen-programm.ts): Kacheln, alle
 * Einladungen über persönliche Links mit Schul-Filter (Schule der einladenden Person) und Sortierung, verdächtige
 * Fälle freigeben oder sperren.
 */
export default async function ProgrammSeite({ searchParams }: { searchParams: Promise<{ schule?: string; sort?: string; richtung?: string; verdacht?: string }> }) {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const sp = await searchParams;
  const schule = schulFilterLesen(sp.schule);
  const nurVerdacht = sp.verdacht === "1";
  const sortierung = sortierungLesen(sp, PROGRAMM_SORTIERUNG, { nach: "datum", richtung: "ab" });
  const params = { schule: sp.schule, sort: sp.sort, richtung: sp.richtung, verdacht: sp.verdacht };
  const [summen, liste, schulen] = await Promise.all([
    programmSummen(),
    programmListe(200, { schule, nach: sortierung.nach, auf: sortierung.richtung === "auf", nurVerdacht }),
    schulenMitPersonen(),
  ]);
  const filterLink = (v: boolean) => {
    const q = new URLSearchParams(Object.entries({ ...params, verdacht: v ? "1" : undefined }).filter((e): e is [string, string] => Boolean(e[1])));
    return `${PFAD}${q.size ? `?${q}` : ""}`;
  };
  const kopf = (nach: string, text: string, erst: "auf" | "ab" = "auf") => (
    <SortierKopf nach={nach} aktuell={sortierung} pfad={PFAD} params={params} erst={erst}>
      {text}
    </SortierKopf>
  );
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel stapel" id="einladen-programm">
        <h2>
          {t.programm} <SchalterBeta schalter="einladen_programm" titel={t.programmSchalter} />
        </h2>
        <p className="leise klein">
          {t.regeln(LERNTAGE, FRIST_TAGE, MONATS_GRENZE, STUFEN.map((s) => `${s.leute} → ${s.titel}${s.plusText ? ` + ${s.plusText}` : ""}`).join(" · "))}{" "}
          <Link href="/admin/einladungslinks">{t.zurListe}</Link>
        </p>
        <div className="zahlen" id="programm-summen">
          <div className="zahl-kachel">
            <b>{summen.letzte30}</b>
            <span>{t.letzte30(summen.gesamt)}</span>
          </div>
          <div className="zahl-kachel" data-echt={summen.echt}>
            <b>{summen.echt}</b>
            <span>{t.echt}</span>
          </div>
          <div className="zahl-kachel">
            <b>{summen.stufen}</b>
            <span>{t.stufen}</span>
          </div>
          <div className="zahl-kachel" data-verdacht={summen.verdacht}>
            <b>{summen.verdacht}</b>
            <span>{t.verdaechtig(summen.gesperrt)}</span>
          </div>
        </div>
        <div className="reihe" style={{ gap: 10, justifyContent: "flex-start", flexWrap: "wrap" }}>
          <SchulFilter schulen={schulen} wert={schule === null ? "" : String(schule)} />
          <Link href={filterLink(!nurVerdacht)} className={`knopf klein ${nurVerdacht ? "" : "geist"}`} id="nur-verdacht">
            {nurVerdacht ? t.alleZeigen : t.nurVerdacht}
          </Link>
        </div>
        {liste.length === 0 ? (
          <p className="leise">{t.keine}</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="programm-liste">
              <thead>
                <tr>
                  {kopf("eingeladen", t.eingeladen)}
                  {kopf("einlader", t.von)}
                  {kopf("schule", t.schule)}
                  {kopf("datum", t.seit, "ab")}
                  <th>{t.mail}</th>
                  {kopf("lerntage", t.lerntage, "ab")}
                  {kopf("status", t.status)}
                  <th />
                </tr>
              </thead>
              <tbody>
                {liste.map((z) => (
                  <tr key={z.id} data-eingeladen={z.benutzername ?? ""} data-status={z.status} data-echt={z.echt ? "ja" : "nein"}>
                    <td>
                      <Link href={`/admin/nutzer/${z.kurzId.toLowerCase()}`}>{[z.vorname, z.nachname].filter(Boolean).join(" ") || z.benutzername || "?"}</Link>{" "}
                      <span className="mono leise klein">
                        {z.benutzername ?? "–"} · {kurzIdAnzeigen("P", z.kurzId)}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/nutzer/${z.einladerKurzId.toLowerCase()}`} className="mono">
                        {z.einlader ?? "?"}
                      </Link>
                    </td>
                    <td className="klein">{z.schule ?? <span className="leise">–</span>}</td>
                    <td className="klein">{datumKurzIn(z.datum, sprache)}</td>
                    <td className="klein">{z.mailOk ? t.bestaetigt : t.offen}</td>
                    <td>
                      {Math.min(z.lerntage, 99)} / {LERNTAGE}
                    </td>
                    <td className="klein">
                      <span className={`konto-tag ${z.echt ? "gut" : z.status === "verdacht" ? "hinweis" : ""}`}>{z.echt ? t.zaehlt : (t.statusText[z.status] ?? z.status)}</span>
                      {z.verdacht && <div className="leise klein">{z.verdacht}</div>}
                    </td>
                    <td>
                      <WertungKnoepfe id={z.id} status={z.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
