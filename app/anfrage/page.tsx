import { permanentRedirect } from "next/navigation";

/** Alte Adresse: das Anfrage-Formular steht seit Etappe 6 auf /fuer-schulen */
export default function AnfrageUmleitung() {
  permanentRedirect("/fuer-schulen#anfrage");
}
