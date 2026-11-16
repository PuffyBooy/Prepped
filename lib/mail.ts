import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { lesen, schreiben } from "@/lib/einstellungen";

/**
 * E-Mails verschicken (über das Postfach deines Mail-Anbieters, z. B. World4You).
 *
 * Die Zugangsdaten stehen in der .env (SMTP_HOST, SMTP_USER, SMTP_PASS …), NICHT in der Datenbank.
 * Wer Benachrichtigungen bekommt und wofür, stellst du im Admin-Bereich ein.
 * Ohne SMTP-Daten ist alles aus: es wird nichts verschickt, die Seite funktioniert trotzdem.
 * Ein Fehler beim Versand bricht nie eine Registrierung o. Ä. ab, er landet nur im Log.
 */

export const mailKonfig = {
  host: process.env.SMTP_HOST?.trim() || "",
  port: Number.parseInt(process.env.SMTP_PORT || "587", 10),
  // 465 = gleich verschlüsselt (SSL/TLS); 587 = STARTTLS (wird dann verschlüsselt)
  secure: (process.env.SMTP_SECURE || "").toLowerCase() === "true" || process.env.SMTP_PORT === "465",
  user: process.env.SMTP_USER?.trim() || "",
  pass: process.env.SMTP_PASS || "",
  absender: process.env.MAIL_ABSENDER?.trim() || process.env.SMTP_USER?.trim() || "",
  antwortAn: process.env.MAIL_ANTWORT_AN?.trim() || "",
  // Empfänger für Benachrichtigungen, falls im Admin-Bereich nichts eingetragen ist
  adminStandard: process.env.MAIL_ADMIN?.trim() || "",
};

export function mailEingerichtet() {
  return Boolean(mailKonfig.host && mailKonfig.user && mailKonfig.pass && mailKonfig.absender);
}

/** Basis-Adresse der Seite für Links in Mails, z. B. https://prepped.at */
export function seitenUrl(pfad = "") {
  const basis = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
  return basis + pfad;
}

const globalFuerMail = globalThis as unknown as { mailTransport?: Transporter };
function transport() {
  if (!globalFuerMail.mailTransport) {
    globalFuerMail.mailTransport = nodemailer.createTransport({
      host: mailKonfig.host,
      port: mailKonfig.port,
      secure: mailKonfig.secure,
      // ohne Verschlüsselung nur zum lokalen Testen (localhost); sonst immer TLS
      requireTLS: !mailKonfig.secure && !["localhost", "127.0.0.1"].includes(mailKonfig.host),
      ignoreTLS: ["localhost", "127.0.0.1"].includes(mailKonfig.host),
      auth: { user: mailKonfig.user, pass: mailKonfig.pass },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });
  }
  return globalFuerMail.mailTransport;
}

function html(text: string, knopf?: { text: string; url: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const absaetze = text
    .split(/\n{2,}/)
    .map((a) => `<p style="margin:0 0 14px">${esc(a).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const k = knopf
    ? `<p style="margin:22px 0"><a href="${esc(knopf.url)}" style="background:#111;color:#c6f432;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:12px;display:inline-block">${esc(knopf.text)}</a></p>`
    : "";
  return `<!doctype html><html lang="de"><body style="margin:0;background:#f2f2ec;font-family:Inter,Segoe UI,Arial,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;padding:28px 18px">
<p style="font-weight:800;font-size:22px;letter-spacing:-0.02em;margin:0 0 18px"><span style="display:inline-block;background:#c6f432;border:2px solid #111;border-radius:6px;width:20px;height:20px;line-height:18px;text-align:center;font-size:15px;vertical-align:-3px">✓</span> prepped</p>
<div style="background:#fff;border:1px solid #e4e4de;border-radius:18px;padding:22px;font-size:16px;line-height:1.5">${absaetze}${k}</div>
<p style="color:#55554f;font-size:12px;margin:16px 4px">Automatische Nachricht von ${esc(seitenUrl())}</p>
</div></body></html>`;
}

export type MailErgebnis = { ok: true } | { ok: false; fehler: string };

/** Eine Mail verschicken. Wirft nie, sondern gibt { ok: false } zurück. */
export async function mailSenden(m: { an: string; betreff: string; text: string; knopf?: { text: string; url: string }; antwortAn?: string }): Promise<MailErgebnis> {
  if (!mailEingerichtet()) return { ok: false, fehler: "E-Mail ist nicht eingerichtet (SMTP-Angaben in der .env fehlen)." };
  try {
    await transport().sendMail({
      from: mailKonfig.absender,
      to: m.an,
      replyTo: m.antwortAn || mailKonfig.antwortAn || undefined,
      subject: m.betreff,
      text: m.knopf ? `${m.text}\n\n${m.knopf.text}: ${m.knopf.url}` : m.text,
      html: html(m.text, m.knopf),
    });
    return { ok: true };
  } catch (e) {
    const fehler = e instanceof Error ? e.message : String(e);
    console.error("[mail] Versand fehlgeschlagen:", fehler);
    return { ok: false, fehler };
  }
}

/* ---------- Benachrichtigungen an dich (Admin) ---------- */

export const EREIGNISSE = {
  registrierung: { schluessel: "mail_bei_registrierung", name: "Neue Registrierung", hilfe: "Jemand legt sich selbst einen Account an (mit Code oder Einladung)." },
  anfrage: { schluessel: "mail_bei_anfrage", name: "Neue Schul-Anfrage", hilfe: "Jemand füllt auf der Startseite „Als Schule anfragen“ aus." },
  einladung: { schluessel: "mail_bei_einladung", name: "Einladung angenommen", hilfe: "Eine eingeladene Lehrkraft oder ein Schüler hat sich registriert." },
  wunsch: { schluessel: "mail_bei_wunsch", name: "Neuer Stoff-Wunsch", hilfe: "Jemand wünscht sich neuen Stoff." },
  mitschrift: { schluessel: "mail_bei_mitschrift", name: "Neue Mitschrift", hilfe: "Jemand lädt eine Mitschrift hoch." },
} as const;
export type Ereignis = keyof typeof EREIGNISSE;
// standardmäßig an: alles, was neue Leute oder Anfragen betrifft
const STANDARD_AN: Ereignis[] = ["registrierung", "anfrage", "einladung"];

const EMPFAENGER_SCHLUESSEL = "mail_admin_empfaenger";

export type MailEinstellungen = { empfaenger: string; ereignisse: Record<Ereignis, boolean> };

export async function mailEinstellungenLesen(): Promise<MailEinstellungen> {
  const namen = Object.keys(EREIGNISSE) as Ereignis[];
  const [empf, ...werte] = await Promise.all([lesen(EMPFAENGER_SCHLUESSEL), ...namen.map((n) => lesen(EREIGNISSE[n].schluessel))]);
  return {
    empfaenger: empf?.trim() || mailKonfig.adminStandard,
    ereignisse: Object.fromEntries(namen.map((n, i) => [n, werte[i] === null ? STANDARD_AN.includes(n) : werte[i] === "ja"])) as Record<Ereignis, boolean>,
  };
}

export async function mailEinstellungenSpeichern(e: MailEinstellungen) {
  await schreiben(EMPFAENGER_SCHLUESSEL, e.empfaenger.trim());
  for (const n of Object.keys(EREIGNISSE) as Ereignis[]) await schreiben(EREIGNISSE[n].schluessel, e.ereignisse[n] ? "ja" : "nein");
}

/** Benachrichtigung an den Admin, wenn für dieses Ereignis eingeschaltet. Fehler werden nur geloggt. */
export async function adminBenachrichtigen(ereignis: Ereignis, betreff: string, text: string, link?: { text: string; pfad: string }, antwortAn?: string) {
  try {
    if (!mailEingerichtet()) return;
    const e = await mailEinstellungenLesen();
    if (!e.empfaenger || !e.ereignisse[ereignis]) return;
    await mailSenden({
      an: e.empfaenger,
      betreff: `[Prepped] ${betreff}`,
      text,
      knopf: link ? { text: link.text, url: seitenUrl(link.pfad) } : undefined,
      antwortAn,
    });
  } catch (e) {
    console.error("[mail] Benachrichtigung fehlgeschlagen:", e);
  }
}
