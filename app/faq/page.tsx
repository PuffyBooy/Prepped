import { permanentRedirect } from "next/navigation";

/** Alte Adresse: FAQ und Hilfe sind eine Seite. Die Fragen stehen in /hilfe#fragen (Englisch: /en/faq). */
export default function FaqAlt() {
  permanentRedirect("/hilfe#fragen");
}
