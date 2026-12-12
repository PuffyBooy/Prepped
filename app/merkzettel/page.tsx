import type { Metadata } from "next";
import { nutzerPflicht } from "@/lib/session";
import Merkliste from "./Merkliste";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Merkzettel: alles, was man mit ☆ markiert hat. Liegt nur im Browser, nicht am Server. */
export default async function MerkzettelSeite() {
  await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">{t.kicker}</p>
        <h1>
          <span className="mark">{t.titel}</span>
        </h1>
        <p className="lead">{t.lead}</p>
      </header>
      <Merkliste />
    </main>
  );
}
