
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { createDb } from "../../../db/client";
import { getMediaDetail } from "../../../services/media";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  try {
    const id = params.id;

    if (!id) {
      return new Response("Media ID is required.", { status: 400 });
    }

    const db = createDb(env.DB);
    const media = await getMediaDetail(db, id);

    if (!media) {
      return new Response("Media not found.", { status: 404 });
    }

    const object = await env.MEDIA.get(media.r2Key);

    if (!object) {
      console.error("Media object missing from R2:", media.r2Key);
      return new Response("Media file not found.", { status: 404 });
    }

    const headers = new Headers();

    object.writeHttpMetadata(headers);

    headers.set("Content-Type", media.mimeType);
    headers.set("Content-Length", String(object.size));
    headers.set("Cache-Control", "public, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Media retrieval failed:", error);

    return new Response("Unable to retrieve media.", {
      status: 500,
    });
  }
};
