import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";

/**
 * Leerer Zustand: gestrichelter Rahmen, Strich-Icon, kurzer Titel, ein Satz, ein Hauptknopf (lime) zum ersten Schritt,
 * optional ein Nebenknopf (Geist). `lime` färbt die Icon-Kachel, wenn hier etwas zu tun ist (z. B. Sackgasse).
 *   <LeerZustand ikon="stern" titel="Noch nichts gemerkt" text="Tipp bei einem Thema auf „Merken“."
 *     knopf={{ href: "/faecher", text: "Zu den Fächern" }} neben={{ href: "/suche", text: "Suchen" }} />
 */
export default function LeerZustand({
  ikon,
  titel,
  text,
  knopf,
  neben,
  lime,
  className,
  children,
}: {
  ikon: IkonName;
  titel?: string;
  text: React.ReactNode;
  knopf?: { href: string; text: string; ikon?: IkonName };
  neben?: { href: string; text: string };
  lime?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={className ? `leer-zustand ${className}` : "leer-zustand"}>
      <span className={lime ? "ikon-kachel lime" : "ikon-kachel"}>
        <Ikon name={ikon} />
      </span>
      {titel && <b>{titel}</b>}
      <p>{text}</p>
      {(knopf || neben) && (
        <div className="leer-knoepfe">
          {knopf && (
            <Link href={knopf.href} className="knopf lime klein">
              {knopf.ikon && <Ikon name={knopf.ikon} groesse={16} />}
              {knopf.text}
            </Link>
          )}
          {neben && (
            <Link href={neben.href} className="knopf geist klein">
              {neben.text}
            </Link>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
