
import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { createDb } from "../../../../../db/client";
import {
  publishProduct,
  archiveProduct,
} from "../../../../../services/products";

export const prerender = false;

export const POST: APIRoute = async ({ request, params, redirect }) => {
  // Development-only protection.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return redirect("/admin/products?error=not_found", 303);
  }

  try {
    const formData = await request.formData();
    const status = formData.get("status");

    const db = createDb(env.DB);

    if (status === "publish") {
      await publishProduct(db, id);

      return redirect(
        `/admin/products/${encodeURIComponent(id)}?success=published`,
        303,
      );
    }

    if (status === "archive") {
      await archiveProduct(db, id);

      return redirect(
        `/admin/products/${encodeURIComponent(id)}?success=archived`,
        303,
      );
    }

    return redirect(
      `/admin/products/${encodeURIComponent(id)}?error=invalid_status`,
      303,
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Product not found."
    ) {
      return redirect("/admin/products?error=not_found", 303);
    }

    console.error("Update product status failed:", error);

    return redirect(
      `/admin/products/${encodeURIComponent(id)}?error=status_update_failed`,
      303,
    );
  }
};
