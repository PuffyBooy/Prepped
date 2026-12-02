import { NurWennAn } from "@/components/Abgeschaltet";

/** Fehlerheft: nur, wenn der Feature-Schalter „fehlerheft“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="fehlerheft">{children}</NurWennAn>;
}
