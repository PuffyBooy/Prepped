import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import Tutor from "@/components/Tutor";
import FachWahl from "./FachWahl";
import BeispielFragen from "./BeispielFragen";
import { chatsLesen } from "@/lib/chats";
import { chatAufbewahrungLesen, tageslimitFuer } from "@/lib/einstellungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, kiSperre } from "@/lib/eltern";
import { faecherLesen } from "@/lib/inhalte";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import type { AktuellerNutzer } from "@/lib/session";
import { fragenHeute, tutorEinstellungenLesen } from "@/lib/tutor";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { inhaltOptionen } from "@/lib/zugang";
import { plusAnzeige } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export type TutorParams = { chat?: string; fach?: string; neu?: string };

/** Tag für die Gruppen links („Heute“, „Gestern“, „Diese Woche“, „Älter“) */
function gruppe(d: Date, t: (typeof TEXTE)["de"]) {
  const tage = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return tage < 1 ? t.heute : tage < 2 ? t.gestern : tage < 7 ? t.dieseWoche : t.aelter;
}

/**
 * Allgemeiner Tutor: fragen zum ganzen eigenen Stoff (alle Fächer oder eins), mit den bisherigen Gesprächen links.
 * Auf den Lernseiten gibt es weiterhin den Tutor zur jeweiligen Seite.
 */
export default async function TutorAnsicht({ ich, sp, oben }: { ich: AktuellerNutzer; sp: TutorParams; oben?: React.ReactNode }) {
  const t = TEXTE[await spracheAktuell()];
  const optionen = await inhaltOptionen(ich);
  const faecher = (await faecherLesen(optionen)).filter((f) => f.themen.length);
  const startChat = Number(sp.chat) || null;
  const [chats, limit, gestellt, einwilligung, chatTage, einst, anbieter, sperre] = await Promise.all([
    ich.ansichtVon ? Promise.resolve([]) : chatsLesen(ich.id, { thema: "allgemein", max: 60 }),
    tageslimitFuer(ich.id),
    fragenHeute(ich.id),
    kiEinwilligungLesen(ich.id),
    chatAufbewahrungLesen(),
    tutorEinstellungenLesen(),
    kiAnbieterLesen(),
    kiSperre(ich),
  ]);
  // Fach: aus dem gewählten Gespräch, sonst aus der Adresse
  const offen = startChat ? chats.find((c) => c.id === startChat) : null;
  const fachSlug = offen ? offen.bereich.split("/")[1] : faecher.some((f) => f.slug === sp.fach) ? sp.fach! : "alle";
  const fach = faecher.find((f) => f.slug === fachSlug);
  const gruppen = new Map<string, typeof chats>();
  for (const c of chats) gruppen.set(gruppe(c.aktualisiertAm, t), [...(gruppen.get(gruppe(c.aktualisiertAm, t)) ?? []), c]);

  if (ich.ansichtVon) {
    return (
      <main className="seite">
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }

  return (
    <main className="tutor-seite">
      {oben}
      <aside className="tutor-seite-liste" aria-label={t.gespraeche}>
        <Link href={fachSlug === "alle" ? "/tutor?neu=1" : `/tutor?neu=1&fach=${fachSlug}`} className="knopf" style={{ justifyContent: "center" }}>
          {t.neuesGespraech}
        </Link>
        <FachWahl key={fachSlug} wert={fachSlug} faecher={faecher.map((f) => ({ slug: f.slug, name: f.name }))} />
        <nav className="tutor-seite-chats">
          {chats.length === 0 && <BeispielFragen />}
          {[...gruppen.entries()].map(([g, liste]) => (
            <div key={g} className="stapel" style={{ gap: 2 }}>
              <span className="menue-titel">{g}</span>
              {liste.map((c) => (
                <Link key={c.id} href={`/tutor?chat=${c.id}`} className={`tutor-seite-chat${c.id === startChat ? " aktiv" : ""}`}>
                  <span>{c.titel}</span>
                  <small>{faecher.find((f) => f.slug === c.bereich.split("/")[1])?.name ?? t.alleFaecher}</small>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href="/chats" className="klein leise">
          {t.vonLernseiten}
        </Link>
      </aside>
      <div className="tutor-seite-chat-bereich">
        <Tutor
          key={fachSlug}
          seite
          frisch={Boolean(sp.neu) || !startChat}
          bereichId={`allgemein/${fachSlug}`}
          titel={fach ? `deinem Stoff in ${fach.name}` : "deinem ganzen Stoff"}
          uebrigStart={Math.max(0, limit - gestellt)}
          limit={limit}
          eingerichtet={einst.apiKeyVorhanden}
          startChat={startChat}
          einwilligung={einwilligung.erteilt}
          kiAnbieter={anbieter.name}
          chatTage={chatTage}
          stimme={!ich.demo && (await tutorSpracheBereit())}
          plus={await plusAnzeige(ich)}
          kiSperre={sperre ? await elternAnzeige(ich.id) : null}
          kiZaehler={await schalterAn("baukasten_modi", ich)}
        />
      </div>
    </main>
  );
}
