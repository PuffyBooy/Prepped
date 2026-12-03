import type { Metadata } from "next";
import Link from "next/link";
import { chatsLesen } from "@/lib/chats";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import ChatLoeschen from "./ChatLoeschen";

/** Beim „Als Nutzer ansehen“ bleiben Tutor-Gespräche privat */
function PrivatHinweis() {
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <LeerZustand ikon="schloss" text="Tutor-Chats sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar." />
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
        <p className="kicker">Konto</p>
        <h1>
          Meine <span className="mark">Tutor-Chats</span>
        </h1>
        <p className="lead">
          Nur du siehst sie. Nach {chatTage} Tagen ohne neue Nachricht werden sie gelöscht.
        </p>
      </header>

      {chats.length === 0 ? (
        <LeerZustand
          ikon="tutor"
          titel="Noch keine Chats"
          text="Frag den Tutor, wenn du hängst – zum ganzen Stoff oder direkt auf einer Lernseite. Deine Gespräche landen dann hier."
          knopf={{ href: "/tutor?neu=1", text: "Tutor fragen" }}
          neben={{ href: "/faecher", text: "Zu den Fächern" }}
        />
      ) : (
        <>
          {[...gruppen.entries()].map(([gruppe, liste]) => (
            <section key={gruppe} className="stapel" style={{ gap: 10 }}>
              <h2>{gruppe}</h2>
              <ul className="chat-liste">
                {liste.map((c) => (
                  <li key={c.id} className="chat-zeile">
                    <span className="chat-zeile-text">
                      {/* die ganze Zeile öffnet das Gespräch (Link über die Zeile gespannt) */}
                      <Link href={`/chats/${c.id}`} className="chat-zeile-link">
                        {c.titel}
                      </Link>
                      <span className="chat-zeile-meta">
                        <span className="abz leise">{name(c.bereich).bereich}</span>
                        <span className="mono klein">{datumMitZeit(c.aktualisiertAm)}</span>
                        <span className="leise klein">
                          {c.anzahl} {c.anzahl === 1 ? "Nachricht" : "Nachrichten"}
                        </span>
                      </span>
                    </span>
                    <Link href={c.bereich.startsWith("allgemein/") ? `/tutor?chat=${c.id}` : `/${c.bereich}?chat=${c.id}`} className="knopf geist klein chat-zeile-knopf">
                      Weiterchatten
                    </Link>
                    <details className="chat-zeile-menue">
                      <summary aria-label={`Mehr zu „${c.titel}“`}>
                        <Ikon name="punkte" groesse={20} strich={2.2} />
                      </summary>
                      <div className="chat-zeile-menue-inhalt">
                        <ChatLoeschen id={c.id} />
                      </div>
                    </details>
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
