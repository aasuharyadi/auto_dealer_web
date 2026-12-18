

import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { media } from "./media";

export type ProductStatus = "draft" | "published" | "archived";

export const products = sqliteTable(
  "products",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    name: text("name").notNull(),

    slug: text("slug").notNull(),

    sku: text("sku"),

    summary: text("summary"),

    description: text("description"),

    imageMediaId: text("image_media_id").references(() => media.id, {
      onDelete: "set null",
    }),

    price: integer("price"),

    compareAtPrice: integer("compare_at_price"),

    currency: text("currency").notNull().default("IDR"),

    status: text("status")
      .$type<ProductStatus>()
      .notNull()
      .default("draft"),

    isFeatured: integer("is_featured", { mode: "boolean" })
      .notNull()
      .default(false),

    sortOrder: integer("sort_order").notNull().default(0),

    publishedAt: integer("published_at", { mode: "timestamp" }),

    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),

    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("products_slug_unique").on(table.slug),
    uniqueIndex("products_sku_unique").on(table.sku),
  ],
);
