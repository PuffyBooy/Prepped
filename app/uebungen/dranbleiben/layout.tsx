import { NurWennAn } from "@/components/Abgeschaltet";

/** Dranbleiben (Tagesziel, Serie, Lernplan rückwärts): nur, wenn der Feature-Schalter „tagesziel“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="tagesziel">{children}</NurWennAn>;
}
