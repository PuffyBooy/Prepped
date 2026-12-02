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
        <p className="kicker">Lernen</p>
        <h1>
          <span className="mark">Merkzettel</span>
        </h1>
        <p className="lead">Was du mit „Merken“ markiert hast. Gilt nur in diesem Browser.</p>
      </header>
      <Merkliste />
    </main>
  );
}
