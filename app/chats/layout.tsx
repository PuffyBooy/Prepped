import { NurWennAn } from "@/components/Abgeschaltet";

/** Tutor-Chats: nur, wenn der Feature-Schalter „ki_tutor“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="ki_tutor">{children}</NurWennAn>;
}
