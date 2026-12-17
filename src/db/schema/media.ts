import {
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),

  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),

  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),

  r2Key: text("r2_key").notNull().unique(),

  altText: text("alt_text"),

  createdAt: integer("created_at", {
    mode: "timestamp",
  })
    .notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp",
  })
    .notNull(),
});