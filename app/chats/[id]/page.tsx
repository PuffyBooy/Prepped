import type { Metadata } from "next";
import { AntwortMitQuellen, AntwortMitTeilen } from "@/components/Tutor";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chatLesen } from "@/lib/chats";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumZeit, TEXTE } from "../texte";
import ChatLoeschen from "../ChatLoeschen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaChat };
}

type Props = { params: Promise<{ id: string }> };

/** Ein gespeichertes Gespräch zum Nachlesen (nur das eigene). */
export default async function ChatSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  if (ich.ansichtVon) notFound(); // Tutor-Chats bleiben privat, auch beim „Als Nutzer ansehen“
  const id = Number.parseInt((await params).id, 10);
  const c = Number.isInteger(id) && id > 0 ? await chatLesen(ich.id, id) : null;
  if (!c) notFound();

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/chats" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueck}
        </Link>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 38px)" }}>{c.titel}</h1>
        <p className="leise klein mono">{datumZeit(c.aktualisiertAm, sprache)}</p>
        <div className="reihe" style={{ gap: 8 }}>
          <Link href={c.bereich.startsWith("allgemein/") ? `/tutor?chat=${c.id}` : `/${c.bereich}?chat=${c.id}`} className="knopf">
            {t.weiterchatten}
          </Link>
          <ChatLoeschen id={c.id} danach="/chats" />
        </div>
      </header>
      <section className="panel chat-nachlesen">
        {c.nachrichten.map((n, i) =>
          // Antwort mit Werkzeugen: ✓-Zeilen und Karten (nur zum Nachlesen, „abhaken?“ ohne Knöpfe)
          n.rolle === "assistant" && n.teile ? (
            <AntwortMitTeilen key={i} text={n.text} teile={n.teile} letzte={false} laeuft={false} />
          ) : (
          <div key={i} className={`blase ${n.rolle}`}>
            {n.mitFoto && <span className="leise klein">{t.mitFoto}</span>}
            {n.rolle === "assistant" ? <AntwortMitQuellen text={n.text} letzte={false} laeuft={false} /> : n.text}
          </div>
          ),
        )}
      </section>
    </main>
  );
}
