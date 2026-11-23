"use client";
// Login-Funktionen für den Browser (Anmelden, Abmelden, Passwort ändern).
import { createAuthClient } from "better-auth/react";
import { twoFactorClient, usernameClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  // twoFactorClient: nach dem Passwort fragt das Login-Formular selbst nach dem Code (kein Umleiten)
  plugins: [usernameClient(), twoFactorClient()],
});
