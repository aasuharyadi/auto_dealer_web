
import type { AppDatabase } from "../db/client";

import {
  createProductRecord,
  getProductById,
  getProductBySku,
  getProductBySlugAnyStatus,
  updateProductRecord,
} from "../db/repositories/products";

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
 * Create a new product.
 * New products are always created as drafts.
 */
export async function createProduct(
  db: AppDatabase,
  input: CreateProductInput,
) {
  validateProductInput(input);

  const name = normalizeText(input.name);
  const sku = input.sku?.trim() || null;

  const slug = await generateUniqueSlug(
    db,
    input.slug?.trim() || name,
  );

  await ensureUniqueSku(db, sku);

  return createProductRecord(db, {
    name,
    slug,
    sku,
    summary: input.summary?.trim() || null,
    description: input.description?.trim() || null,
    price: input.price ?? null,
    compareAtPrice: input.compareAtPrice ?? null,
    currency: input.currency?.trim().toUpperCase() || "IDR",
    status: "draft",
    isFeatured: input.isFeatured ?? false,
    sortOrder: input.sortOrder ?? 0,
    publishedAt: null,
  });
}

/**
 * Update an existing product.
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

  const data: UpdateProductInput = { ...input };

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

  return updateProductRecord(db, id, data);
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
