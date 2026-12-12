import type { Metadata } from "next";
import Link from "next/link";
import { chatsLesen } from "@/lib/chats";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumZeit, TEXTE } from "./texte";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import ChatLoeschen from "./ChatLoeschen";

/** Beim „Als Nutzer ansehen“ bleiben Tutor-Gespräche privat */
function PrivatHinweis({ t }: { t: (typeof TEXTE)["de"] }) {
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <LeerZustand ikon="schloss" text={t.privat} />
    </main>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/** Alle eigenen Tutor-Gespräche, nach Thema gruppiert. Nur die eigene Person sieht sie. */
export default async function ChatsSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  if (ich.ansichtVon) return <PrivatHinweis t={t} />;
  const [chats, faecher, chatTage] = await Promise.all([chatsLesen(ich.id, { max: 200 }), faecherLesen({ auchUnsichtbare: true }), chatAufbewahrungLesen()]);

  const texte = t;
  const name = (bereich: string) => {
    const [f, t, b] = bereich.split("/");
    if (f === "allgemein") return { gruppe: texte.ganzerStoff, bereich: faecher.find((x) => x.slug === t)?.name ?? texte.alleFaecher };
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
        <p className="kicker">{t.kicker}</p>
        <h1>
          {t.titelVor}
          <span className="mark">{t.titelMark}</span>
        </h1>
        <p className="lead">
          {t.lead(chatTage)}
        </p>
      </header>

      {chats.length === 0 ? (
        <LeerZustand
          ikon="tutor"
          titel={t.leerTitel}
          text={t.leerText}
          knopf={{ href: "/tutor?neu=1", text: t.tutorFragen }}
          neben={{ href: "/faecher", text: t.zuFaechern }}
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
                        <span className="mono klein">{datumZeit(c.aktualisiertAm, sprache)}</span>
                        <span className="leise klein">
                          {t.nachrichten(c.anzahl)}
                        </span>
                      </span>
                    </span>
                    <Link href={c.bereich.startsWith("allgemein/") ? `/tutor?chat=${c.id}` : `/${c.bereich}?chat=${c.id}`} className="knopf geist klein chat-zeile-knopf">
                      {t.weiterchatten}
                    </Link>
                    <details className="chat-zeile-menue">
                      <summary aria-label={t.mehrZu(c.titel)}>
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
