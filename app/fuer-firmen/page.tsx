import { permanentRedirect } from "next/navigation";

/** Alte Adresse: „Sponsoring“ heißt jetzt „Kooperationen“ (/kooperationen). */
export default function FuerFirmenAlt() {
  permanentRedirect("/kooperationen");
}
