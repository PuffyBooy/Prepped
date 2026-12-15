import { NurWennAn } from "@/components/Abgeschaltet";

/** „Gemeinsam lernen“: Lernräume nur, wenn der Feature-Schalter „gemeinsam_lernen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="gemeinsam_lernen">{children}</NurWennAn>;
}
