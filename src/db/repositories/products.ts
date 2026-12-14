
import {
  and,
  asc,
  desc,
  eq,
  exists,
} from "drizzle-orm";

import type { AppDatabase } from "../client";
import { categories } from "../schema/categories";
import { productCategories } from "../schema/product-categories";
import { products } from "../schema/products";

/**
 * Get all published products.
 */
export async function getPublishedProducts(db: AppDatabase) {
  return db
    .select()
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(desc(products.publishedAt), asc(products.sortOrder));
}

/**
 * Get all published featured products.
 */
export async function getFeaturedProducts(db: AppDatabase) {
  return db
    .select()
    .from(products)
    .where(
      and(
        eq(products.status, "published"),
        eq(products.isFeatured, true),
      ),
    )
    .orderBy(desc(products.publishedAt), asc(products.sortOrder));
}

/**
 * Get a published product by its slug.
 */
export async function getProductBySlug(
  db: AppDatabase,
  slug: string,
) {
  const result = await db
    .select()
    .from(products)
    .where(
      and(
        eq(products.slug, slug),
        eq(products.status, "published"),
      ),
    )
    .limit(1);

  return result[0] ?? null;
}

/**
 * Get published products belonging to an active category.
 */
export async function getProductsByCategory(
  db: AppDatabase,
  categorySlug: string,
) {
  return db
    .select()
    .from(products)
    .where(
      and(
        eq(products.status, "published"),
        exists(
          db
            .select({ id: productCategories.productId })
            .from(productCategories)
            .innerJoin(
              categories,
              eq(productCategories.categoryId, categories.id),
            )
            .where(
              and(
                eq(productCategories.productId, products.id),
                eq(categories.slug, categorySlug),
                eq(categories.isActive, true),
              ),
            ),
        ),
      ),
    )
    .orderBy(desc(products.publishedAt), asc(products.sortOrder));
}
