import { NurWennAn } from "@/components/Abgeschaltet";

/** Notenrechner „Was brauche ich für den Zweier?“: nur, wenn der Feature-Schalter „notenrechner“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="notenrechner">{children}</NurWennAn>;
}
