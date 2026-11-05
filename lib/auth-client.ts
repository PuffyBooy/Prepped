"use client";
// Login-Funktionen für den Browser (Anmelden, Abmelden, Passwort ändern).
import { createAuthClient } from "better-auth/react";
import { usernameClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [usernameClient()],
});
