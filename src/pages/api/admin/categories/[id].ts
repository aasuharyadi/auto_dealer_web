
import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { createDb } from "../../../../db/client";
import { updateCategory } from "../../../../services/categories";

export const prerender = false;

function getString(value: FormDataEntryValue | null): string {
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

export const POST: APIRoute = async ({ request, params, redirect }) => {
  // Development-only protection.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return redirect("/admin/categories?error=not_found", 303);
  }

  try {
    const formData = await request.formData();

    const name = getString(formData.get("name"));
    const slug = getString(formData.get("slug"));
    const description = getString(formData.get("description"));
    const imageUrl = getString(formData.get("imageUrl"));
    const sortOrderValue = getString(formData.get("sortOrder"));

    // Required field validation.
    if (!name) {
      return redirect(
        `/admin/categories/${id}/edit?error=name_required`,
        303,
      );
    }

    if (name.length > 120) {
      return redirect(
        `/admin/categories/${id}/edit?error=name_too_long`,
        303,
      );
    }

    if (slug.length > 150) {
      return redirect(
        `/admin/categories/${id}/edit?error=slug_too_long`,
        303,
      );
    }

    if (description.length > 1000) {
      return redirect(
        `/admin/categories/${id}/edit?error=description_too_long`,
        303,
      );
    }

    if (!isValidImageUrl(imageUrl)) {
      return redirect(
        `/admin/categories/${id}/edit?error=invalid_image_url`,
        303,
      );
    }

    const sortOrder = Number(sortOrderValue);

    if (
      !sortOrderValue ||
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0
    ) {
      return redirect(
        `/admin/categories/${id}/edit?error=invalid_sort_order`,
        303,
      );
    }

    const db = createDb(env.DB);

    await updateCategory(db, id, {
      name,
      slug: slug || undefined,
      description: description || null,
      imageUrl: imageUrl || null,
      sortOrder,
    });

    return redirect("/admin/categories?success=updated", 303);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Category not found."
    ) {
      return redirect("/admin/categories?error=not_found", 303);
    }

    console.error("Update category failed:", error);

    return redirect(
      `/admin/categories/${id}/edit?error=update_failed`,
      303,
    );
  }
};
