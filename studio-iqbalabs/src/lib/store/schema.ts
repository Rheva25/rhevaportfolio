import { index, int, longtext, mysqlTable, primaryKey, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

// Setiap baris menyimpan objek lengkapnya di kolom `data` (JSON berupa teks),
// ditambah beberapa kolom terpisah untuk urutan dan pencarian.
// Kalau mengubah tabel di sini, ubah juga ddl.ts dan php/schema.sql.

export const projects = mysqlTable(
  "studio_projects",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    token: varchar("token", { length: 96 }).notNull(),
    createdAt: varchar("created_at", { length: 32 }).notNull(),
    data: longtext("data").notNull(),
  },
  (t) => [uniqueIndex("studio_projects_token").on(t.token), index("studio_projects_created").on(t.createdAt)],
);

export const activity = mysqlTable(
  "studio_activity",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    at: varchar("at", { length: 32 }).notNull(),
    projectId: varchar("project_id", { length: 64 }),
    data: longtext("data").notNull(),
  },
  (t) => [index("studio_activity_at").on(t.at), index("studio_activity_project").on(t.projectId)],
);

export const outbox = mysqlTable(
  "studio_outbox",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    at: varchar("at", { length: 32 }).notNull(),
    projectId: varchar("project_id", { length: 64 }),
    data: longtext("data").notNull(),
  },
  (t) => [index("studio_outbox_at").on(t.at), index("studio_outbox_project").on(t.projectId)],
);

export const settings = mysqlTable("studio_settings", {
  id: varchar("id", { length: 32 }).primaryKey(),
  data: longtext("data").notNull(),
});

// Ruang rancang per project (obrolan PM, rangkuman, hasil unit, berkas). Terpisah dari studio_projects
// supaya daftar project yang dibaca tiap halaman dashboard tetap ringan.
export const design = mysqlTable("studio_design", {
  projectId: varchar("project_id", { length: 64 }).primaryKey(),
  updatedAt: varchar("updated_at", { length: 32 }).notNull(),
  data: longtext("data").notNull(),
});

// Buku nomor (Pengaturan > Penomoran). Primary key (seri, periode, nomor) mencegah nomor dobel.
export const seq = mysqlTable(
  "studio_seq",
  {
    series: varchar("series", { length: 40 }).notNull(),
    period: varchar("period", { length: 16 }).notNull(),
    n: int("n").notNull(),
    at: varchar("at", { length: 32 }).notNull(),
    data: longtext("data").notNull(),
  },
  (t) => [primaryKey({ columns: [t.series, t.period, t.n] }), index("studio_seq_at").on(t.at)],
);

export const numbers = mysqlTable(
  "studio_numbers",
  { year: int("year").notNull(), n: int("n").notNull() },
  (t) => [primaryKey({ columns: [t.year, t.n] })],
);
