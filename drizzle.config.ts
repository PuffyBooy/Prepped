import { defineConfig } from "drizzle-kit";

// Konfiguration für drizzle-kit (erzeugt Migrationen aus lib/db/schema.ts)
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://sacrelernen:devpass@localhost:5432/sacrelernen",
  },
});
