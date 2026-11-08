import type { Metadata } from "next";
import { nutzerPflicht } from "@/lib/session";
import Merkliste from "./Merkliste";

export const metadata: Metadata = { title: "Merkzettel" };

/** Merkzettel: alles, was man mit ☆ markiert hat. Liegt nur im Browser, nicht am Server. */
export default async function MerkzettelSeite() {
  await nutzerPflicht();
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Merkzettel</h1>
        <p className="lead">
          Themen und Bereiche, die du mit ☆ markiert hast. Der Merkzettel liegt nur in diesem Browser: am Handy und am Computer hast du jeweils
          einen eigenen.
        </p>
      </header>
      <Merkliste />
    </main>
  );
}
