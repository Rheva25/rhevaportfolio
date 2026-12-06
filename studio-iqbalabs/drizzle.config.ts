import { defineConfig } from "drizzle-kit";

// Hanya untuk `npx drizzle-kit push` kalau MySQL bisa diakses langsung (DATABASE_URL).
// Lewat jembatan PHP tabel dibuat otomatis oleh aplikasi, jadi file ini tidak wajib.
export default defineConfig({
  dialect: "mysql",
  schema: "./src/lib/store/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL ?? "mysql://user:password@localhost:3306/studio" },
});
