import { NurWennAn } from "@/components/Abgeschaltet";
import "./karte.css";

/** Wissenslandkarte: nur, wenn der Feature-Schalter „wissenslandkarte“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="wissenslandkarte">{children}</NurWennAn>;
}
