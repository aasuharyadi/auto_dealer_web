
import type { AppDatabase } from "../db/client";

import {
  createCategoryRecord,
  getAllCategories,
  getCategoryById,
  getCategoryBySlugAnyStatus,
  updateCategoryRecord,
  countProductsByCategory,
  deleteCategoryRecord,
} from "../db/repositories/categories";

/**
 * Get all categories for admin management.
 */
export async function getCategories(db: AppDatabase) {
  return getAllCategories(db);
}

/**
 * Get a category by ID for admin management.
 */
export async function getCategoryForAdmin(
  db: AppDatabase,
  id: string,
) {
  return getCategoryById(db, id);
}

export interface CreateCategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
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

function validateCategoryInput(
  input: CreateCategoryInput | UpdateCategoryInput,
) {
  if (input.name !== undefined && !normalizeText(input.name)) {
    throw new Error("Category name is required.");
  }

  if (
    input.slug !== undefined &&
    !createSlug(input.slug)
  ) {
    throw new Error("Category slug is invalid.");
  }

  if (
    input.sortOrder !== undefined &&
    (!Number.isInteger(input.sortOrder) || input.sortOrder < 0)
  ) {
    throw new Error("Sort order must be a non-negative integer.");
  }
}

async function generateUniqueSlug(
  db: AppDatabase,
  source: string,
  currentCategoryId?: string,
) {
  const baseSlug = createSlug(source);

  if (!baseSlug) {
    throw new Error("Unable to generate a valid category slug.");
  }

  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await getCategoryBySlugAnyStatus(db, candidate);

    if (!existing || existing.id === currentCategoryId) {
      return candidate;
    }

    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}

/**
 * Create a new category.
 */
export async function createCategory(
  db: AppDatabase,
  input: CreateCategoryInput,
) {
  validateCategoryInput(input);

  const name = normalizeText(input.name);

  const slug = await generateUniqueSlug(
    db,
    input.slug?.trim() || name,
  );

  return createCategoryRecord(db, {
    name,
    slug,
    description: input.description?.trim() || null,
    imageUrl: input.imageUrl?.trim() || null,
    sortOrder: input.sortOrder ?? 0,
    isActive: true,
  });
}

/**
 * Update an existing category.
 */
export async function updateCategory(
  db: AppDatabase,
  id: string,
  input: UpdateCategoryInput,
) {
  validateCategoryInput(input);

  const existingCategory = await getCategoryById(db, id);

  if (!existingCategory) {
    throw new Error("Category not found.");
  }

  const data: UpdateCategoryInput = { ...input };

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

  if (input.description !== undefined) {
    data.description = input.description?.trim() || null;
  }

  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl?.trim() || null;
  }

  return updateCategoryRecord(db, id, data);
}

/**
 * Activate a category.
 */
export async function activateCategory(
  db: AppDatabase,
  id: string,
) {
  const category = await getCategoryById(db, id);

  if (!category) {
    throw new Error("Category not found.");
  }

  return updateCategoryRecord(db, id, {
    isActive: true,
  });
}

/**
 * Deactivate a category.
 */
export async function deactivateCategory(
  db: AppDatabase,
  id: string,
) {
  const category = await getCategoryById(db, id);

  if (!category) {
    throw new Error("Category not found.");
  }

  return updateCategoryRecord(db, id, {
    isActive: false,
  });
}

/**
 * Safely delete a category.
 * Categories associated with products cannot be deleted.
 */
export async function deleteCategory(
  db: AppDatabase,
  id: string,
) {
  const category = await getCategoryById(db, id);

  if (!category) {
    throw new Error("Category not found.");
  }

  const productCount = await countProductsByCategory(db, id);

  if (productCount > 0) {
    throw new Error(
      `Cannot delete category. It is currently used by ${productCount} product(s).`,
    );
  }

  return deleteCategoryRecord(db, id);
}
