import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { count, countDistinct, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { loginFehlversuch } from "@/lib/db/schema";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { backupZielLesen, serverStatusLesen, type Ampel } from "@/lib/system";
import { zweiFaktorStand } from "@/lib/zwei-faktor";

/**
 * Sicherheits-Ampel (Admin → System → Sicherheit): was ist gut, was sollte man noch tun – jeweils mit dem Weg dorthin.
 * Rot nur bei echten Lücken; Zwei-Faktor ist freiwillig und darum höchstens gelb.
 */
export type Pruefung = { id: string; name: string; ampel: Ampel; wert: string; hilfe: string; link?: { href: string; text: string } };

const tageHer = (iso: string | null | undefined) => (iso ? (Date.now() - new Date(iso).getTime()) / 86_400_000 : Infinity);
const SCHLUESSEL_AUFTRAG = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".schluessel-auftrag");

export async function schluesselwechselAnfordern() {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(SCHLUESSEL_AUFTRAG, new Date().toISOString());
}
export async function schluesselwechselAngefordert() {
  return fs
    .stat(SCHLUESSEL_AUFTRAG)
    .then((s) => s.mtime)
    .catch(() => null);
}

export async function sicherheitPruefen(): Promise<Pruefung[]> {
  const [zf, server, ziel, [fehl]] = await Promise.all([
    zweiFaktorStand(),
    serverStatusLesen(),
    backupZielLesen(),
    db
      .select({ n: count(), namen: countDistinct(loginFehlversuch.benutzername) })
      .from(loginFehlversuch)
      .where(gte(loginFehlversuch.erstelltAm, sql`now() - interval '24 hours'`)),
  ]);
  const p: Pruefung[] = [];

  // 1. Zwei-Faktor (freiwillig)
  p.push({
    id: "zwei-faktor",
    name: "Zwei-Faktor",
    ampel: zf.admins > 0 && zf.adminsAn === zf.admins ? "gut" : "warnung",
    wert: `Admin ${zf.adminsAn} von ${zf.admins}`,
    hilfe: `Lehrkräfte ${zf.lehrkraefteAn} von ${zf.lehrkraefte}. Freiwillig – für Admins empfohlen, weil sie alles sehen.`,
    link: { href: "/konto/sicherheit#zwei-faktor", text: "Für mich einschalten" },
  });

  // 2. HTTPS
  const url = process.env.BETTER_AUTH_URL ?? "";
  p.push({
    id: "https",
    name: "Verschlüsselte Verbindung",
    ampel: url.startsWith("https://") ? "gut" : "fehler",
    wert: url.startsWith("https://") ? "HTTPS" : "kein HTTPS",
    hilfe: url.startsWith("https://") ? "Passwörter und Daten gehen verschlüsselt durchs Netz." : "Die Seite läuft ohne HTTPS – einmal sudo bash scripts/nginx-einrichten.sh (README).",
  });

  // 3. Updates der App
  const updateTage = tageHer(server?.updateZeit || server?.commitZeit);
  p.push({
    id: "updates",
    name: "Updates der App",
    ampel: !server ? "aus" : server.updateFehler ? "fehler" : updateTage > 60 ? "warnung" : "gut",
    wert: !server ? "unbekannt" : server.updateModus === "knopf" ? "auf Knopfdruck" : "automatisch",
    hilfe: !server
      ? "Der Server meldet sich nicht (automatisches Update einrichten, README)."
      : server.updateFehler
        ? "Das letzte Update ist fehlgeschlagen."
        : updateTage > 60
          ? `Seit ${Math.round(updateTage)} Tagen kein Update.`
          : "Sicherheits-Updates der verwendeten Pakete kommen über GitHub (Dependabot) und dann wie jedes Update.",
    link: { href: "/admin/updates", text: "Updates" },
  });

  // 4. Server: Sperren, SSH, Betriebssystem-Updates, Firewall
  const h = server?.server;
  if (!h) {
    p.push({ id: "server", name: "Server", ampel: "aus", wert: "unbekannt", hilfe: "Kommt mit dem nächsten Update des Servers (scripts/server-pflege.sh)." });
  } else {
    const webSperren = h.fail2ban.includes("prepped-login");
    p.push({
      id: "fail2ban",
      name: "Sperren bei Angriffen",
      ampel: h.fail2ban === "fehlt" || h.fail2ban === "aus" ? "fehler" : webSperren ? "gut" : "warnung",
      wert: h.fail2ban === "fehlt" ? "fehlt" : h.fail2ban === "aus" ? "aus" : webSperren ? "SSH + Lernseite" : "nur SSH",
      hilfe: webSperren
        ? "Wer Passwörter durchprobiert oder nach Lücken sucht, wird an der Firewall gesperrt (fail2ban)."
        : "Einmal am Server: sudo bash scripts/haerten.sh – sperrt auch Angreifer auf der Lernseite.",
    });
    p.push({
      id: "ssh",
      name: "Server-Zugang (SSH)",
      ampel: h.sshPasswort === "aus" ? "gut" : "warnung",
      wert: h.sshPasswort === "aus" ? "nur mit Schlüssel" : "Passwort erlaubt",
      hilfe: h.sshPasswort === "aus" ? "Niemand kann das Server-Passwort erraten." : "Sicherer: Anmeldung am Server nur mit SSH-Schlüssel (README → Sicherheit).",
    });
    p.push({
      id: "os",
      name: "Updates des Servers",
      ampel: h.osUpdates === "an" ? "gut" : "fehler",
      wert: h.osUpdates === "an" ? "automatisch" : "aus",
      hilfe: h.osUpdates === "an" ? "Sicherheits-Updates von Linux kommen jede Nacht von selbst." : "Einmal am Server: sudo bash scripts/haerten.sh",
    });
    p.push({
      id: "firewall",
      name: "Firewall",
      ampel: h.firewall === "an" ? "gut" : "warnung",
      wert: h.firewall === "an" ? "an" : "aus",
      hilfe: h.firewall === "an" ? "Von außen offen sind nur die nötigen Zugänge." : "install.sh richtet sie ein (nur SSH und Webseite). Bei Oracle Cloud reicht auch die Security List.",
    });
  }

  // 5. Backups außer Haus, verschlüsselt
  const resticOk = Boolean(server?.resticZeit) && !server?.resticFehler && tageHer(server?.resticZeit) < 2;
  p.push({
    id: "backup",
    name: "Backup außer Haus",
    ampel: !ziel.aktiv ? "warnung" : !ziel.verschluesselt ? "warnung" : resticOk ? "gut" : "fehler",
    wert: !ziel.aktiv ? "keins" : ziel.verschluesselt ? (resticOk ? "verschlüsselt" : "Problem") : "unverschlüsselt",
    hilfe: !ziel.aktiv
      ? "Brennt der Server ab, ist alles weg. Ein zweiter Server (auch ein Raspberry Pi zu Hause) reicht."
      : !ziel.verschluesselt
        ? "Wer den zweiten Server knackt, kann die Backups lesen. Besser: „verschlüsselt“ einschalten."
        : resticOk
          ? "Der zweite Server sieht nur verschlüsselte Daten."
          : `Die letzte verschlüsselte Sicherung hat nicht geklappt${server?.resticFehler ? `: ${server.resticFehler.slice(0, 100)}` : "."}`,
    link: { href: "/admin/system#verschluesselt", text: "Zustand & Backup" },
  });

  // 6. Hauptschlüssel
  const seit = server?.schluessel?.seit ? (Date.now() / 1000 - server.schluessel.seit) / 86400 : null;
  p.push({
    id: "schluessel",
    name: "Hauptschlüssel",
    ampel: server?.schluessel?.ok === "0" ? "fehler" : seit !== null && seit > 365 ? "warnung" : server ? "gut" : "aus",
    wert: seit === null ? "nie gewechselt" : seit < 1 ? "heute gewechselt" : `vor ${Math.round(seit)} Tagen`,
    hilfe:
      server?.schluessel?.ok === "0"
        ? `Letzter Wechsel fehlgeschlagen: ${server.schluessel.text}`.slice(0, 160)
        : "Verschlüsselt die Einstellungen (KI-Key, Mail-Passwort) und unterschreibt die Anmeldungen. Wechseln bei Verdacht oder einmal im Jahr.",
    link: { href: "#schluessel", text: "Wechseln" },
  });

  // 7. Anmeldeversuche
  const n = Number(fehl?.n ?? 0);
  p.push({
    id: "anmeldungen",
    name: "Falsche Anmeldungen (24 Std.)",
    ampel: n > 100 ? "warnung" : "gut",
    wert: String(n),
    hilfe: `${n ? `Bei ${fehl?.namen ?? 0} Benutzernamen. ` : ""}${n > 100 ? "Ungewöhnlich viele – vielleicht probiert jemand Passwörter durch. " : ""}Nach mehreren falschen Versuchen wartet ein Benutzername ein paar Minuten.`,
    link: { href: "/admin/protokoll", text: "Protokoll" },
  });
  return p;
}
