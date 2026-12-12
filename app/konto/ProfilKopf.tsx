import { GruenderAbzeichen } from "@/components/PlusAbzeichen";
import { AvatarSvg } from "@/components/Avatar";
import type { Avatar } from "@/lib/avatar";
import { BILD_FARBEN, initialen, type BildFarbe } from "@/lib/konto-bereiche";
import type { AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/** Profilkopf: Bild mit Initialen, Name, @Benutzername, Nummer, Rolle, Gründer-Abzeichen, Schule und Klassen */
export default async function ProfilKopf({ nutzer, farbe, gruender, zeile, avatar = null }: { nutzer: AktuellerNutzer; farbe: BildFarbe; gruender: boolean; zeile: string; avatar?: Avatar | null }) {
  const f = BILD_FARBEN[farbe];
  const t = TEXTE[await spracheAktuell()];
  const name = [nutzer.vorname, nutzer.nachname].filter(Boolean).join(" ");
  return (
    <div className="konto-karte konto-profilkopf">
      {avatar ? (
        <span className="avatar konto-avatar gross" aria-hidden>
          <AvatarSvg a={avatar} groesse={84} />
        </span>
      ) : (
        <span className="konto-bild" style={{ background: f.farbe, color: f.text }} aria-hidden>
          {initialen(nutzer)}
        </span>
      )}
      <div>
        <h2>{name || nutzer.benutzername}</h2>
        <p className="konto-profil-unter">
          {name && <span className="leise">@{nutzer.benutzername}</span>}
          <span className="konto-nummer mono">#{nutzer.nummer}</span>
          <span className="konto-tag" data-rolle={nutzer.rolle}>
            {t.rolle[nutzer.rolle]}
          </span>
          {gruender && <GruenderAbzeichen />}
        </p>
        {zeile && <p className="leise klein">{zeile}</p>}
      </div>
    </div>
  );
}
