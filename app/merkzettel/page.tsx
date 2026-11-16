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
          Was du mit ☆ markiert hast. Gilt nur in diesem Browser.
        </p>
      </header>
      <Merkliste />
    </main>
  );
}
