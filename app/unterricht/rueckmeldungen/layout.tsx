import { NurWennAn } from "@/components/Abgeschaltet";

/** Wünsche & Fragen der Lehrkraft: nur, wenn der Feature-Schalter „wuensche_fragen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="wuensche_fragen">{children}</NurWennAn>;
}
