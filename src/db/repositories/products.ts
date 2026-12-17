
import {
  and,
  asc,
  desc,
  eq,
  exists,
  inArray,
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


export async function getCatalogProducts(db: AppDatabase) {
  const productList = await db
    .select()
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(desc(products.publishedAt), asc(products.sortOrder));

  if (productList.length === 0) {
    return [];
  }

  const productIds = productList.map((product) => product.id);

  const categoryList = await db
    .select({
      productId: productCategories.productId,
      name: categories.name,
      slug: categories.slug,
    })
    .from(productCategories)
    .innerJoin(
      categories,
      eq(productCategories.categoryId, categories.id),
    )
    .where(
      and(
        inArray(productCategories.productId, productIds),
        eq(categories.isActive, true),
      ),
    );

  return productList.map((product) => ({
    ...product,
    categories: categoryList
      .filter((category) => category.productId === product.id)
      .map(({ name, slug }) => ({ name, slug })),
  }));
}


export async function getProductDetailBySlug(
  db: AppDatabase,
  slug: string,
) {
  const product = await getProductBySlug(db, slug);

  if (!product) {
    return null;
  }

  const categoryList = await db
    .select({
      categoryName: categories.name,
      slug: categories.slug,
    })
    .from(productCategories)
    .innerJoin(
      categories,
      eq(productCategories.categoryId, categories.id),
    )
    .where(
      and(
        eq(productCategories.productId, product.id),
        eq(categories.isActive, true),
      ),
    );

  return {
    ...product,
    categories: categoryList,
  };
}


/**
 * Create a product record.
 */
export async function createProductRecord(
  db: AppDatabase,
  data: typeof products.$inferInsert,
) {
  const result = await db
    .insert(products)
    .values(data)
    .returning();

  return result[0] ?? null;
}

/**
 * Update a product record.
 */
export async function updateProductRecord(
  db: AppDatabase,
  id: string,
  data: Partial<
    Pick<
      typeof products.$inferInsert,
      | "name"
      | "slug"
      | "sku"
      | "summary"
      | "description"
      | "price"
      | "compareAtPrice"
      | "currency"
      | "status"
      | "isFeatured"
      | "sortOrder"
      | "publishedAt"
    >
  >,
) {
  const result = await db
    .update(products)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(products.id, id))
    .returning();

  return result[0] ?? null;
}


/**
 * Get a product by ID, regardless of status.
 */
export async function getProductById(
  db: AppDatabase,
  id: string,
) {
  const result = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  return result[0] ?? null;
}

/**
 * Get a product by slug, regardless of status.
 */
export async function getProductBySlugAnyStatus(
  db: AppDatabase,
  slug: string,
) {
  const result = await db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);

  return result[0] ?? null;
}

/**
 * Get a product by SKU.
 */
export async function getProductBySku(
  db: AppDatabase,
  sku: string,
) {
  const result = await db
    .select()
    .from(products)
    .where(eq(products.sku, sku))
    .limit(1);

  return result[0] ?? null;
}
