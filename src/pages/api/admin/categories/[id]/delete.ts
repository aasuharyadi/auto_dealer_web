
import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { createDb } from "../../../../../db/client";
import { deleteCategory } from "../../../../../services/categories";

export const prerender = false;

export const POST: APIRoute = async ({ params, redirect }) => {
  // Development-only protection.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return redirect("/admin/categories?error=not_found", 303);
  }

  try {
    const db = createDb(env.DB);

    await deleteCategory(db, id);

    return redirect("/admin/categories?success=deleted", 303);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Category not found.") {
        return redirect("/admin/categories?error=not_found", 303);
      }

      if (error.message.startsWith("Cannot delete category.")) {
        return redirect(
          `/admin/categories?error=in_use&id=${encodeURIComponent(id)}`,
          303,
        );
      }
    }

    console.error("Delete category failed:", error);

    return redirect("/admin/categories?error=delete_failed", 303);
  }
};
