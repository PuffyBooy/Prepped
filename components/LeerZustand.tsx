import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";

/**
 * Leerer Zustand (Etappe 6): gestrichelter Rahmen, Strich-Icon, ein Satz, ein Geist-Knopf zur nächsten Handlung.
 *   <LeerZustand ikon="stern" text="Noch nichts gemerkt." knopf={{ href: "/faecher", text: "Zu den Fächern" }} />
 */
export default function LeerZustand({
  ikon,
  titel,
  text,
  knopf,
  className,
  children,
}: {
  ikon: IkonName;
  titel?: string;
  text: React.ReactNode;
  knopf?: { href: string; text: string };
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={className ? `leer-zustand ${className}` : "leer-zustand"}>
      <span className="ikon-kachel">
        <Ikon name={ikon} />
      </span>
      {titel && <b>{titel}</b>}
      <p>{text}</p>
      {knopf && (
        <Link href={knopf.href} className="knopf geist klein">
          {knopf.text}
        </Link>
      )}
      {children}
    </div>
  );
}
