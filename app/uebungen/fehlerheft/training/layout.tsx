import { NurWennAn } from "@/components/Abgeschaltet";

/** Fehler-Training: nur, wenn der Feature-Schalter „fehler_training“ an ist (lib/schalter.ts); Fehlerheft und Übungen prüfen die Layouts darüber */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="fehler_training">{children}</NurWennAn>;
}
