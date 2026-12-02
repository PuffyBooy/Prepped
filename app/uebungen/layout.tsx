import { NurWennAn } from "@/components/Abgeschaltet";

/** Übungen (auch Fehlerheft und Matura): nur, wenn der Feature-Schalter „uebungen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="uebungen">{children}</NurWennAn>;
}
