
import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { createDb } from "../../../../../db/client";
import {
  activateCategory,
  deactivateCategory,
} from "../../../../../services/categories";

export const prerender = false;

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
    const status = formData.get("status");

    const db = createDb(env.DB);

    if (status === "activate") {
      await activateCategory(db, id);

      return redirect("/admin/categories?success=activated", 303);
    }

    if (status === "deactivate") {
      await deactivateCategory(db, id);

      return redirect("/admin/categories?success=deactivated", 303);
    }

    return redirect("/admin/categories?error=invalid_status", 303);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Category not found."
    ) {
      return redirect("/admin/categories?error=not_found", 303);
    }

    console.error("Update category status failed:", error);

    return redirect("/admin/categories?error=status_update_failed", 303);
  }
};
