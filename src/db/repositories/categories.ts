
import { asc, count, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import { categories, productCategories  } from "../schema";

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
 * Get all categories (active and inactive) ordered by sort order.
 */
export async function getAllCategories(db: AppDatabase) {
  return db
    .select()
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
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


/**
 * Get a category by ID.
 */
export async function getCategoryById(
  db: AppDatabase,
  id: string,
) {
  const result = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  return result[0] ?? null;
}


/**
 * Count products associated with a category.
 */
export async function countProductsByCategory(
  db: AppDatabase,
  categoryId: string,
) {
  const result = await db
    .select({ total: count() })
    .from(productCategories)
    .where(eq(productCategories.categoryId, categoryId));

  return result[0]?.total ?? 0;
}

/**
 * Get a category by slug, regardless of active status.
 */
export async function getCategoryBySlugAnyStatus(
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

/**
 * Create a category record.
 */
export async function createCategoryRecord(
  db: AppDatabase,
  data: typeof categories.$inferInsert,
) {
  const result = await db
    .insert(categories)
    .values(data)
    .returning();

  return result[0] ?? null;
}

/**
 * Update a category record.
 */
export async function updateCategoryRecord(
  db: AppDatabase,
  id: string,
  data: Partial<
    Pick<
      typeof categories.$inferInsert,
      | "name"
      | "slug"
      | "description"
      | "imageUrl"
      | "sortOrder"
      | "isActive"
    >
  >,
) {
  const result = await db
    .update(categories)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  return result[0] ?? null;
}

/**
 * Delete a category record.
 */
export async function deleteCategoryRecord(
  db: AppDatabase,
  id: string,
) {
  const result = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning();

  return result[0] ?? null;
}
