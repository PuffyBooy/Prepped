import { NurWennAn } from "@/components/Abgeschaltet";

/** Etappe 11: Vokabeln & Verben – nur, wenn der Feature-Schalter „sprachen_trainer“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="sprachen_trainer">{children}</NurWennAn>;
}
