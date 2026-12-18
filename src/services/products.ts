
import type { AppDatabase } from "../db/client";

import {
  createProductCategoryRecords,
  deleteProductCategoryRecords,
  createProductRecord,
  deleteProductRecord,
  getActiveCategoryIds,
  getAdminProducts,
  getProductById,
  getProductBySku,
  getProductBySlugAnyStatus,
  updateProductRecord,
  getAdminProductDetailById,
} from "../db/repositories/products";

import { getMediaById } from "../db/repositories/media";

/**
 * Get all products for admin management.
 */
export async function getProductsForAdmin(db: AppDatabase) {
  return getAdminProducts(db);
}

export interface CreateProductInput {
  name: string;
  slug?: string;
  sku?: string | null;
  summary?: string | null;
  description?: string | null;
  price?: number | null;
  compareAtPrice?: number | null;
  currency?: string;
  isFeatured?: boolean;
  sortOrder?: number;
  categoryIds?: string[];
  imageMediaId?: string | null;
}

export interface UpdateProductInput {
  name?: string;
  slug?: string;
  sku?: string | null;
  summary?: string | null;
  description?: string | null;
  price?: number | null;
  compareAtPrice?: number | null;
  currency?: string;
  isFeatured?: boolean;
  sortOrder?: number;
  categoryIds?: string[];
  imageMediaId?: string | null;
}

function normalizeText(value: string) {
  return value.trim();
}

function createSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validateProductInput(
  input: CreateProductInput | UpdateProductInput,
) {
  if (input.name !== undefined && !normalizeText(input.name)) {
    throw new Error("Product name is required.");
  }

  if (
    input.price !== undefined &&
    input.price !== null &&
    (!Number.isInteger(input.price) || input.price < 0)
  ) {
    throw new Error("Product price must be a non-negative integer.");
  }

  if (
    input.compareAtPrice !== undefined &&
    input.compareAtPrice !== null &&
    (!Number.isInteger(input.compareAtPrice) || input.compareAtPrice < 0)
  ) {
    throw new Error("Compare-at price must be a non-negative integer.");
  }

  if (
    input.sortOrder !== undefined &&
    (!Number.isInteger(input.sortOrder) || input.sortOrder < 0)
  ) {
    throw new Error("Sort order must be a non-negative integer.");
  }

  if (
    input.slug !== undefined &&
    !createSlug(input.slug)
  ) {
    throw new Error("Product slug is invalid.");
  }

  if (
    input.currency !== undefined &&
    !/^[A-Za-z]{3}$/.test(input.currency.trim())
  ) {
    throw new Error("Currency must be a valid three-letter code.");
  }
}

async function ensureValidMedia(
  db: AppDatabase,
  imageMediaId: string | null | undefined,
) {
  if (imageMediaId == null) return;

  const mediaItem = await getMediaById(db, imageMediaId);

  if (!mediaItem) {
    throw new Error("Selected product image is invalid.");
  }
}

async function generateUniqueSlug(
  db: AppDatabase,
  source: string,
  currentProductId?: string,
) {
  const baseSlug = createSlug(source);

  if (!baseSlug) {
    throw new Error("Unable to generate a valid product slug.");
  }

  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await getProductBySlugAnyStatus(db, candidate);

    if (!existing || existing.id === currentProductId) {
      return candidate;
    }

    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}

async function ensureUniqueSku(
  db: AppDatabase,
  sku: string | null | undefined,
  currentProductId?: string,
) {
  if (!sku) return;

  const existing = await getProductBySku(db, sku);

  if (existing && existing.id !== currentProductId) {
    throw new Error("Product SKU already exists.");
  }
}


/**
 * Create a new product with category assignments.
 * New products are always created as drafts.
 */
export async function createProduct(
  db: AppDatabase,
  input: CreateProductInput,
) {
  validateProductInput(input);

  const name = normalizeText(input.name);
  const sku = input.sku?.trim() || null;

  const categoryIds = [
    ...new Set(
      (input.categoryIds ?? []).filter((id) => id.trim() !== ""),
    ),
  ];

  const slug = await generateUniqueSlug(
    db,
    input.slug?.trim() || name,
  );

  await ensureUniqueSku(db, sku);

  // Validate selected categories.
  const validCategories = await getActiveCategoryIds(
    db,
    categoryIds,
  );

  if (validCategories.length !== categoryIds.length) {
    throw new Error("One or more selected categories are invalid.");
  }

  await ensureValidMedia(db, input.imageMediaId);

  // Create product record.
  const product = await createProductRecord(db, {
    name,
    slug,
    sku,
    summary: input.summary?.trim() || null,
    description: input.description?.trim() || null,
    imageMediaId: input.imageMediaId ?? null,
    price: input.price ?? null,
    compareAtPrice: input.compareAtPrice ?? null,
    currency: input.currency?.trim().toUpperCase() || "IDR",
    status: "draft",
    isFeatured: input.isFeatured ?? false,
    sortOrder: input.sortOrder ?? 0,
    publishedAt: null,
  });

  if (!product) {
    throw new Error("Unable to create product.");
  }

  // Assign selected categories.
  try {
    await createProductCategoryRecords(
      db,
      product.id,
      categoryIds,
    );
  } catch (error) {
    // Cleanup product if category assignment fails.
    try {
      await deleteProductRecord(db, product.id);
    } catch (cleanupError) {
      console.error("Product cleanup error:", cleanupError);
    }

    throw error;
  }

  return product;
}


/**
 * Update an existing product and its category assignments.
 */
export async function updateProduct(
  db: AppDatabase,
  id: string,
  input: UpdateProductInput,
) {
  validateProductInput(input);

  const existingProduct = await getProductById(db, id);

  if (!existingProduct) {
    throw new Error("Product not found.");
  }

  if (input.imageMediaId !== undefined) {
    await ensureValidMedia(db, input.imageMediaId);
  }

  const {
    categoryIds: requestedCategoryIds,
    ...productInput
  } = input;

  const data: Omit<UpdateProductInput, "categoryIds"> = {
    ...productInput,
  };

  if (input.name !== undefined) {
    data.name = normalizeText(input.name);
  }

  if (input.slug !== undefined) {
    data.slug = await generateUniqueSlug(
      db,
      input.slug,
      id,
    );
  }

  if (input.sku !== undefined) {
    data.sku = input.sku?.trim() || null;
    await ensureUniqueSku(db, data.sku, id);
  }

  if (input.summary !== undefined) {
    data.summary = input.summary?.trim() || null;
  }

  if (input.description !== undefined) {
    data.description = input.description?.trim() || null;
  }

  if (input.currency !== undefined) {
    data.currency = input.currency.trim().toUpperCase();
  }

  let previousCategoryIds: string[] = [];
  let newCategoryIds: string[] | undefined;

  if (requestedCategoryIds !== undefined) {
    newCategoryIds = [
      ...new Set(
        requestedCategoryIds
          .map((categoryId) => categoryId.trim())
          .filter(Boolean),
      ),
    ];

    const validCategories = await getActiveCategoryIds(
      db,
      newCategoryIds,
    );

    if (validCategories.length !== newCategoryIds.length) {
      throw new Error("One or more selected categories are invalid.");
    }

    const currentDetail = await getAdminProductDetailById(
      db,
      id,
    );

    previousCategoryIds =
      currentDetail?.categories.map((category) => category.id) ?? [];
  }

  const updatedProduct = await updateProductRecord(
    db,
    id,
    data,
  );

  if (!updatedProduct) {
    throw new Error("Unable to update product.");
  }

  if (newCategoryIds !== undefined) {
    try {
      await deleteProductCategoryRecords(db, id);

      await createProductCategoryRecords(
        db,
        id,
        newCategoryIds,
      );
    } catch (error) {
      // Best-effort restoration of previous category assignments.
      try {
        await deleteProductCategoryRecords(db, id);

        await createProductCategoryRecords(
          db,
          id,
          previousCategoryIds,
        );
      } catch (rollbackError) {
        console.error(
          "Product category rollback error:",
          rollbackError,
        );
      }

      throw error;
    }
  }

  return updatedProduct;
}


/**
 * Delete a product.
 */
export async function deleteProduct(
  db: AppDatabase,
  id: string,
) {
  const product = await getProductById(db, id);

  if (!product) {
    throw new Error("Product not found.");
  }

  const deletedProduct = await deleteProductRecord(db, id);

  if (!deletedProduct) {
    throw new Error("Unable to delete product.");
  }

  return deletedProduct;
}


/**
 * Publish a product.
 */
export async function publishProduct(
  db: AppDatabase,
  id: string,
) {
  const product = await getProductById(db, id);

  if (!product) {
    throw new Error("Product not found.");
  }

  if (!product.name.trim() || !product.slug.trim()) {
    throw new Error("Product name and slug are required before publishing.");
  }

  return updateProductRecord(db, id, {
    status: "published",
    publishedAt: product.publishedAt ?? new Date(),
  });
}

/**
 * Archive a product.
 */
export async function archiveProduct(
  db: AppDatabase,
  id: string,
) {
  const product = await getProductById(db, id);

  if (!product) {
    throw new Error("Product not found.");
  }

  return updateProductRecord(db, id, {
    status: "archived",
  });
}

/**
 * Get a product detail for admin management.
 */
export async function getProductDetailForAdmin(
  db: AppDatabase,
  id: string,
) {
  return getAdminProductDetailById(db, id);
}
