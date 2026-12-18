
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
import { media } from "../schema/media";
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
      | "imageMediaId"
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
 * Get a product detail by ID for admin management,
 * including all assigned categories.
 */
export async function getAdminProductDetailById(
  db: AppDatabase,
  id: string,
) {
  const product = await getProductById(db, id);

  if (!product) {
    return null;
  }

  const categoryList = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      isActive: categories.isActive,
    })
    .from(productCategories)
    .innerJoin(
      categories,
      eq(productCategories.categoryId, categories.id),
    )
    .where(eq(productCategories.productId, id));

  return {
    ...product,
    categories: categoryList,
  };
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


/**
 * Get all products for admin management,
 * including their assigned categories.
 */
export async function getAdminProducts(db: AppDatabase) {
    const productList = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      sku: products.sku,
      summary: products.summary,
      description: products.description,
      price: products.price,
      compareAtPrice: products.compareAtPrice,
      currency: products.currency,
      status: products.status,
      isFeatured: products.isFeatured,
      sortOrder: products.sortOrder,
      publishedAt: products.publishedAt,
      imageMediaId: products.imageMediaId,
      imageFilename: media.originalName,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(media, eq(products.imageMediaId, media.id))
    .orderBy(desc(products.updatedAt), asc(products.sortOrder));

  if (productList.length === 0) {
    return [];
  }

  const productIds = productList.map((product) => product.id);

  const categoryList = await db
    .select({
      productId: productCategories.productId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
    .from(productCategories)
    .innerJoin(
      categories,
      eq(productCategories.categoryId, categories.id),
    )
    .where(inArray(productCategories.productId, productIds));

  return productList.map((product) => ({
    ...product,
    categories: categoryList
      .filter((category) => category.productId === product.id)
      .map(({ id, name, slug }) => ({ id, name, slug })),
  }));
}


/**
 * Get valid active category IDs.
 */
export async function getActiveCategoryIds(
  db: AppDatabase,
  categoryIds: string[],
) {
  if (categoryIds.length === 0) {
    return [];
  }

  return db
    .select({
      id: categories.id,
    })
    .from(categories)
    .where(
      and(
        inArray(categories.id, categoryIds),
        eq(categories.isActive, true),
      ),
    );
}

/**
 * Assign categories to a product.
 */
export async function createProductCategoryRecords(
  db: AppDatabase,
  productId: string,
  categoryIds: string[],
) {
  if (categoryIds.length === 0) {
    return [];
  }

  return db
    .insert(productCategories)
    .values(
      categoryIds.map((categoryId) => ({
        productId,
        categoryId,
      })),
    )
    .returning();
}


/**
 * Delete all category assignments for a product.
 */
export async function deleteProductCategoryRecords(
  db: AppDatabase,
  productId: string,
) {
  return db
    .delete(productCategories)
    .where(eq(productCategories.productId, productId))
    .returning();
}


/**
 * Delete a product record.
 */
export async function deleteProductRecord(
  db: AppDatabase,
  id: string,
) {
  return db
    .delete(products)
    .where(eq(products.id, id))
    .returning();
}


/**
 * Get products using a specific media item.
 */
export async function getProductsUsingMedia(
  db: AppDatabase,
  mediaId: string,
) {
  return db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.status,
    })
    .from(products)
    .where(eq(products.imageMediaId, mediaId));
}
