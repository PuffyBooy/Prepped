import { NurWennAn } from "@/components/Abgeschaltet";

/** Meine Kurse: nur, wenn der Feature-Schalter „kurse“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="kurse">{children}</NurWennAn>;
}
