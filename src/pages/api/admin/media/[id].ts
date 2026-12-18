
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { createDb } from "../../../../db/client";
import { updateMediaAltText } from "../../../../services/media";

export const prerender = false;

export const PATCH: APIRoute = async ({ request, params }) => {
  // Development only until Admin authentication is implemented.
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  const id = params.id;

  if (!id) {
    return new Response(
      JSON.stringify({ error: "Media ID is required." }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("altText" in body) ||
      (body.altText !== null && typeof body.altText !== "string")
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid alt text." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const altText =
      typeof body.altText === "string"
        ? body.altText.trim()
        : null;

    if (altText !== null && altText.length > 500) {
      return new Response(
        JSON.stringify({
          error: "Alt text must not exceed 500 characters.",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const db = createDb(env.DB);

    const updatedMedia = await updateMediaAltText(
      db,
      id,
      altText || null,
    );

    return new Response(
      JSON.stringify({
        success: true,
        media: {
          id: updatedMedia.id,
          altText: updatedMedia.altText,
          updatedAt: updatedMedia.updatedAt,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Update media alt text error:", error);

    if (
      error instanceof Error &&
      error.message === "Media not found."
    ) {
      return new Response(
        JSON.stringify({ error: "Media not found." }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    return new Response(
      JSON.stringify({ error: "Unable to update media metadata." }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
};
