import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { createDb } from "../../../../../db/client";
import { deleteProduct } from "../../../../../services/products";

export const prerender = false;

export const POST: APIRoute = async ({ params, redirect }) => {
  // Development-only protection.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return redirect("/admin/products?error=not_found", 303);
  }

  try {
    const db = createDb(env.DB);

    await deleteProduct(db, id);

    return redirect("/admin/products?success=deleted", 303);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Product not found.") {
        return redirect("/admin/products?error=not_found", 303);
      }
    }

    console.error("Delete product failed:", error);

    return redirect("/admin/products?error=delete_failed", 303);
  }
};
