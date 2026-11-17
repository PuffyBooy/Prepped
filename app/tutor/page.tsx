import type { Metadata } from "next";
import Link from "next/link";
import Tutor from "@/components/Tutor";
import { chatsLesen } from "@/lib/chats";
import { chatAufbewahrungLesen, tageslimitFuer } from "@/lib/einstellungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { faecherLesen } from "@/lib/inhalte";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { nutzerPflicht } from "@/lib/session";
import { fragenHeute, tutorEinstellungenLesen } from "@/lib/tutor";
import { inhaltOptionen } from "@/lib/zugang";

export const metadata: Metadata = { title: "Tutor" };

type Props = { searchParams: Promise<{ chat?: string; fach?: string; neu?: string }> };

/** Tag für die Gruppen links („Heute“, „Gestern“, „Diese Woche“, „Älter“) */
function gruppe(d: Date) {
  const tage = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return tage < 1 ? "Heute" : tage < 2 ? "Gestern" : tage < 7 ? "Diese Woche" : "Älter";
}

/**
 * Allgemeiner Tutor: fragen zum ganzen eigenen Stoff (alle Fächer oder eins), mit den bisherigen Gesprächen links.
 * Auf den Lernseiten gibt es weiterhin den Tutor zur jeweiligen Seite.
 */
export default async function TutorSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sp = await searchParams;
  const optionen = await inhaltOptionen(ich);
  const faecher = (await faecherLesen(optionen)).filter((f) => f.themen.length);
  const startChat = Number(sp.chat) || null;
  const [chats, limit, gestellt, einwilligung, chatTage, einst, anbieter] = await Promise.all([
    ich.ansichtVon ? Promise.resolve([]) : chatsLesen(ich.id, { thema: "allgemein", max: 60 }),
    tageslimitFuer(ich.id),
    fragenHeute(ich.id),
    kiEinwilligungLesen(ich.id),
    chatAufbewahrungLesen(),
    tutorEinstellungenLesen(),
    kiAnbieterLesen(),
  ]);
  // Fach: aus dem gewählten Gespräch, sonst aus der Adresse
  const offen = startChat ? chats.find((c) => c.id === startChat) : null;
  const fachSlug = offen ? offen.bereich.split("/")[1] : faecher.some((f) => f.slug === sp.fach) ? sp.fach! : "alle";
  const fach = faecher.find((f) => f.slug === fachSlug);
  const gruppen = new Map<string, typeof chats>();
  for (const c of chats) gruppen.set(gruppe(c.aktualisiertAm), [...(gruppen.get(gruppe(c.aktualisiertAm)) ?? []), c]);

  if (ich.ansichtVon) {
    return (
      <main className="seite">
        <p className="panel leise">Tutor-Gespräche sind privat – beim „Als Nutzer ansehen“ gibt es keinen Tutor.</p>
      </main>
    );
  }

  return (
    <main className="tutor-seite">
      <aside className="tutor-seite-liste" aria-label="Gespräche">
        <Link href={fachSlug === "alle" ? "/tutor?neu=1" : `/tutor?neu=1&fach=${fachSlug}`} className="knopf" style={{ justifyContent: "center" }}>
          + Neues Gespräch
        </Link>
        <form className="tutor-seite-fach" action="/tutor">
          <input type="hidden" name="neu" value="1" />
          <label className="klein leise" htmlFor="tutor-fach">
            Worum geht&apos;s?
          </label>
          <select className="eingabe" id="tutor-fach" name="fach" defaultValue={fachSlug} key={fachSlug}>
            <option value="alle">Alle Fächer</option>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </select>
          <button className="knopf geist klein" type="submit">
            Wechseln
          </button>
        </form>
        <nav className="tutor-seite-chats">
          {chats.length === 0 && <p className="leise klein">Noch keine Gespräche.</p>}
          {[...gruppen.entries()].map(([g, liste]) => (
            <div key={g} className="stapel" style={{ gap: 2 }}>
              <span className="menue-titel">{g}</span>
              {liste.map((c) => (
                <Link key={c.id} href={`/tutor?chat=${c.id}`} className={`tutor-seite-chat${c.id === startChat ? " aktiv" : ""}`}>
                  <span>{c.titel}</span>
                  <small>{faecher.find((f) => f.slug === c.bereich.split("/")[1])?.name ?? "Alle Fächer"}</small>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href="/chats" className="klein leise">
          Gespräche von Lernseiten →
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
        />
      </div>
    </main>
  );
}
