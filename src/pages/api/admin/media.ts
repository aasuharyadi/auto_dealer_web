
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { createDb } from "../../../db/client";
import {
  createMedia,
  deleteMediaWithR2,
} from "../../../services/media";

export const prerender = false;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  let uploadedR2Key: string | null = null;

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (!contentType.includes("multipart/form-data")) {
      return Response.json(
        { success: false, message: "Request must use multipart/form-data." },
        { status: 415 },
      );
    }

    const formData = await request.formData();

    const file = formData.get("file");
    const altTextValue = formData.get("altText");

    if (!(file instanceof File)) {
      return Response.json(
        { success: false, message: "File is required." },
        { status: 400 },
      );
    }

    if (file.size <= 0) {
      return Response.json(
        { success: false, message: "File must not be empty." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return Response.json(
        { success: false, message: "File size must not exceed 5 MB." },
        { status: 413 },
      );
    }

    const extension = ALLOWED_MIME_TYPES[file.type];

    if (!extension) {
      return Response.json(
        {
          success: false,
          message: "Unsupported file type. Allowed: JPEG, PNG, WebP, AVIF.",
        },
        { status: 415 },
      );
    }

    if (!file.name.trim() || file.name.length > 255) {
      return Response.json(
        { success: false, message: "Invalid original filename." },
        { status: 400 },
      );
    }

    const altText =
      typeof altTextValue === "string" ? altTextValue.trim() : "";

    if (altText.length > 500) {
      return Response.json(
        { success: false, message: "Alt text must not exceed 500 characters." },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID();
    const filename = `${id}.${extension}`;
    const r2Key = `media/${filename}`;

    await env.MEDIA.put(r2Key, file.stream(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    uploadedR2Key = r2Key;

    const db = createDb(env.DB);

    const mediaRecord = await createMedia(db, {
      id,
      filename,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      r2Key,
      altText: altText || null,
    });

    return Response.json(
      {
        success: true,
        message: "Media uploaded successfully.",
        data: {
          id: mediaRecord.id,
          filename: mediaRecord.filename,
          originalName: mediaRecord.originalName,
          mimeType: mediaRecord.mimeType,
          size: mediaRecord.size,
          r2Key: mediaRecord.r2Key,
          altText: mediaRecord.altText,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Media upload failed:", error);

    if (uploadedR2Key) {
      try {
        await env.MEDIA.delete(uploadedR2Key);
      } catch (cleanupError) {
        console.error("R2 rollback failed:", cleanupError);
      }
    }

    return Response.json(
      {
        success: false,
        message: "Unable to upload media.",
      },
      { status: 500 },
    );
  }
};


export const DELETE: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (!contentType.includes("application/json")) {
      return Response.json(
        {
          success: false,
          message: "Request must use application/json.",
        },
        { status: 415 },
      );
    }

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("id" in body) ||
      typeof body.id !== "string" ||
      !body.id.trim()
    ) {
      return Response.json(
        {
          success: false,
          message: "Valid media ID is required.",
        },
        { status: 400 },
      );
    }

    const db = createDb(env.DB);

    const deletedMedia = await deleteMediaWithR2(
      db,
      env.MEDIA,
      body.id,
    );

    return Response.json({
      success: true,
      message: "Media deleted successfully.",
      data: {
        id: deletedMedia.id,
        filename: deletedMedia.filename,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message === "Media not found.") {
      return Response.json(
        { success: false, message },
        { status: 404 },
      );
    }

    if (message.startsWith("MEDIA_IN_USE:")) {
      const productNames = message.slice("MEDIA_IN_USE:".length);

      return Response.json(
        {
          success: false,
          message: "Media is currently being used by products.",
          products: productNames.split(", "),
        },
        { status: 409 },
      );
    }

    console.error("Media deletion failed:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to delete media.",
      },
      { status: 500 },
    );
  }
};
