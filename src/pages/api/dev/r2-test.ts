
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

export const GET: APIRoute = async () => {
  if (!import.meta.env.DEV) {
    return new Response(null, { status: 404 });
  }

  try {
    const testKey = "dev/r2-connection-test.txt";
    const testContent = "R2 local connection successful.";

    await env.MEDIA.put(testKey, testContent);

    const object = await env.MEDIA.get(testKey);

    if (!object) {
      throw new Error("Unable to read object from R2.");
    }

    const content = await object.text();

    await env.MEDIA.delete(testKey);

    return Response.json({
      success: true,
      message: "R2 local connection successful.",
      test: {
        upload: true,
        read: content === testContent,
        delete: true,
      },
    });
  } catch (error) {
    console.error("R2 connection test failed:", error);

    return Response.json(
      {
        success: false,
        message: "R2 local connection test failed.",
      },
      { status: 500 },
    );
  }
};
