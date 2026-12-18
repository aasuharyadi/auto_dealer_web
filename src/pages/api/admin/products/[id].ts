
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { createDb } from "../../../../db/client";
import { updateProduct } from "../../../../services/products";

export const prerender = false;

function redirectTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: path,
    },
  });
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function getOptionalNumber(value: string): number | null {
  if (value === "") return null;

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error("Invalid number.");
  }

  return number;
}

export const POST: APIRoute = async ({ request, params }) => {
  // Development only until Admin authentication is implemented.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return new Response(null, { status: 400 });
  }

  const editPath = `/admin/products/${encodeURIComponent(id)}/edit`;

  try {
    const formData = await request.formData();

    const name = getString(formData, "name");
    const slug = getString(formData, "slug");
    const sku = getString(formData, "sku");
    const summary = getString(formData, "summary");
    const description = getString(formData, "description");
    const imageMediaId = getString(formData, "imageMediaId") || null;
    const rawPrice = getString(formData, "price");
    const rawCompareAtPrice = getString(formData, "compareAtPrice");
    const currency = getString(formData, "currency") || "IDR";
    const rawSortOrder = getString(formData, "sortOrder");

    const categoryIds = formData
      .getAll("categoryIds")
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean);

    const isFeatured = formData.get("isFeatured") === "true";

    // Validate product name.
    if (!name) {
      return redirectTo(`${editPath}?error=name_required`);
    }

    if (name.length > 120) {
      return redirectTo(`${editPath}?error=name_too_long`);
    }

    // Validate slug.
    if (slug.length > 150) {
      return redirectTo(`${editPath}?error=slug_too_long`);
    }

    // Validate SKU.
    if (sku.length > 100) {
      return redirectTo(`${editPath}?error=sku_too_long`);
    }

    // Validate summary.
    if (summary.length > 300) {
      return redirectTo(`${editPath}?error=summary_too_long`);
    }

    // Validate description.
    if (description.length > 5000) {
      return redirectTo(`${editPath}?error=description_too_long`);
    }

    // Validate price.
    let price: number | null;

    try {
      price = getOptionalNumber(rawPrice);
    } catch {
      return redirectTo(`${editPath}?error=invalid_price`);
    }

    // Validate compare-at price.
    let compareAtPrice: number | null;

    try {
      compareAtPrice = getOptionalNumber(rawCompareAtPrice);
    } catch {
      return redirectTo(
        `${editPath}?error=invalid_compare_at_price`,
      );
    }

    // Validate sort order.
    const sortOrder = rawSortOrder === "" ? 0 : Number(rawSortOrder);

    if (!Number.isSafeInteger(sortOrder) || sortOrder < 0) {
      return redirectTo(`${editPath}?error=invalid_sort_order`);
    }

    // Validate currency.
    if (!/^[A-Za-z]{3}$/.test(currency)) {
      return redirectTo(`${editPath}?error=update_failed`);
    }

    // Validate category selection.
    if (
      categoryIds.length > 20 ||
      categoryIds.some((categoryId) => categoryId.length > 100)
    ) {
      return redirectTo(`${editPath}?error=invalid_category`);
    }

    const db = createDb(env.DB);

    await updateProduct(db, id, {
      name,
      slug: slug || undefined,
      sku: sku || null,
      summary: summary || null,
      description: description || null,
      imageMediaId,
      price,
      compareAtPrice,
      currency,
      isFeatured,
      sortOrder,
      categoryIds,
    });

    return redirectTo(`/admin/products/${encodeURIComponent(id)}`);
  } catch (error) {
    console.error("Update product error:", error);

    if (error instanceof Error) {
      if (error.message === "Product SKU already exists.") {
        return redirectTo(`${editPath}?error=duplicate_sku`);
      }

      if (
        error.message ===
        "One or more selected categories are invalid."
      ) {
        return redirectTo(`${editPath}?error=invalid_category`);
      }

      if (error.message === "Product not found.") {
        return new Response(null, { status: 404 });
      }

      if (error.message === "Product name is required.") {
        return redirectTo(`${editPath}?error=name_required`);
      }
    }

    return redirectTo(`${editPath}?error=update_failed`);
  }
};
