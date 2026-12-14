
import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import { categories } from "../schema";

/**
 * Get all active categories ordered by sort order.
 */
export async function getActiveCategories(db: AppDatabase) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));
}

/**
 * Get a category by its slug.
 */
export async function getCategoryBySlug(
  db: AppDatabase,
  slug: string,
) {
  const result = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);

  return result[0] ?? null;
}
