import type { Metadata } from "next";
import Link from "next/link";
import { chatsLesen } from "@/lib/chats";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import ChatLoeschen from "./ChatLoeschen";

/** Beim „Als Nutzer ansehen“ bleiben Tutor-Gespräche privat */
function PrivatHinweis() {
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <p className="panel">🔒 Tutor-Chats sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.</p>
    </main>
  );
}

export const metadata: Metadata = { title: "Meine Tutor-Chats" };

/** Alle eigenen Tutor-Gespräche, nach Thema gruppiert. Nur die eigene Person sieht sie. */
export default async function ChatsSeite() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return <PrivatHinweis />;
  const [chats, faecher, chatTage] = await Promise.all([chatsLesen(ich.id, { max: 200 }), faecherLesen({ auchUnsichtbare: true }), chatAufbewahrungLesen()]);

  const name = (bereich: string) => {
    const [f, t, b] = bereich.split("/");
    if (f === "allgemein") return { gruppe: "Tutor · ganzer Stoff", bereich: faecher.find((x) => x.slug === t)?.name ?? "alle Fächer" };
    const fach = faecher.find((x) => x.slug === f);
    const thema = fach?.themen.find((x) => x.slug === t);
    const ber = thema?.bereiche.find((x) => x.slug === b);
    return { gruppe: `${fach?.name ?? f} · ${thema?.titel ?? t}`, bereich: ber?.titel ?? b };
  };
  const gruppen = new Map<string, typeof chats>();
  for (const c of chats) {
    const g = name(c.bereich).gruppe;
    gruppen.set(g, [...(gruppen.get(g) ?? []), c]);
  }

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Meine Tutor-Chats</h1>
        <p className="lead">
          Nur du siehst sie. Nach {chatTage} Tagen ohne neue Nachricht werden sie gelöscht.
        </p>
      </header>

      {chats.length === 0 ? (
        <p className="panel leise">Noch keine Gespräche. Öffne ein Thema und klick rechts unten auf „Frag den Tutor“.</p>
      ) : (
        <>
          {[...gruppen.entries()].map(([gruppe, liste]) => (
            <section key={gruppe} className="stapel" style={{ gap: 10 }}>
              <h2>{gruppe}</h2>
              <ul className="wunsch-liste">
                {liste.map((c) => (
                  <li key={c.id} className="wunsch">
                    <div className="wunsch-kopf">
                      <span className="abzeichen grau">{name(c.bereich).bereich}</span>
                      <span className="leise klein mono">{datumMitZeit(c.aktualisiertAm)}</span>
                      <span className="leise klein">{c.anzahl} {c.anzahl === 1 ? "Nachricht" : "Nachrichten"}</span>
                    </div>
                    <Link href={`/chats/${c.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                      {c.titel}
                    </Link>
                    <div className="reihe" style={{ gap: 6 }}>
                      <Link href={`/chats/${c.id}`} className="knopf geist klein">
                        Ansehen
                      </Link>
                      <Link href={c.bereich.startsWith("allgemein/") ? `/tutor?chat=${c.id}` : `/${c.bereich}?chat=${c.id}`} className="knopf geist klein">
                        Weiterchatten
                      </Link>
                      <ChatLoeschen id={c.id} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="reihe">
            <ChatLoeschen id="alle" />
          </div>
        </>
      )}
    </main>
  );
}
