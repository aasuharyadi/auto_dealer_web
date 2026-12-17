
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { createDb } from "../../../db/client";
import { createCategory } from "../../../services/categories";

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

function isValidImageUrl(value: string): boolean {
  if (!value) return true;

  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const POST: APIRoute = async ({ request }) => {
  // Development only until Admin authentication is implemented.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  try {
    const formData = await request.formData();

    const name = getString(formData, "name");
    const slug = getString(formData, "slug");
    const description = getString(formData, "description");
    const imageUrl = getString(formData, "imageUrl");
    const rawSortOrder = getString(formData, "sortOrder");

    // Validate category name.
    if (!name) {
      return redirectTo(
        "/admin/categories/new?error=name_required",
      );
    }

    if (name.length > 120) {
      return redirectTo(
        "/admin/categories/new?error=name_too_long",
      );
    }

    // Validate slug length.
    if (slug.length > 150) {
      return redirectTo(
        "/admin/categories/new?error=slug_too_long",
      );
    }

    // Validate description length.
    if (description.length > 1000) {
      return redirectTo(
        "/admin/categories/new?error=description_too_long",
      );
    }

    // Validate image URL.
    if (!isValidImageUrl(imageUrl)) {
      return redirectTo(
        "/admin/categories/new?error=invalid_image_url",
      );
    }

    // Validate sort order.
    const sortOrder = rawSortOrder === ""
      ? 0
      : Number(rawSortOrder);

    if (
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0
    ) {
      return redirectTo(
        "/admin/categories/new?error=invalid_sort_order",
      );
    }

    const db = createDb(env.DB);

    await createCategory(db, {
      name,
      slug: slug || undefined,
      description: description || null,
      imageUrl: imageUrl || null,
      sortOrder,
    });

    return redirectTo(
      "/admin/categories?success=created",
    );
  } catch (error) {
    console.error("Create category error:", error);

    return redirectTo(
      "/admin/categories/new?error=create_failed",
    );
  }
};
