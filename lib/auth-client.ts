"use client";
// Login-Funktionen für den Browser (Anmelden, Abmelden, Passwort ändern, Passkeys).
import { createAuthClient } from "better-auth/react";
import { twoFactorClient, usernameClient } from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";

export const authClient = createAuthClient({
  // twoFactorClient: nach dem Passwort (oder dem Code per Mail) fragt das Login-Formular selbst nach dem App-Code
  // passkeyClient: Passkeys im Konto anlegen und damit anmelden (Face ID, Fingerabdruck, Windows Hello)
  plugins: [usernameClient(), twoFactorClient(), passkeyClient()],
});
