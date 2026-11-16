"use client";
import { COOKIE_EREIGNIS } from "./CookieBanner";

/** Link in der Fußzeile: Cookie-Auswahl wieder öffnen */
export default function CookieLink() {
  return (
    <button type="button" className="link-knopf" onClick={() => window.dispatchEvent(new Event(COOKIE_EREIGNIS))}>
      Cookies
    </button>
  );
}
