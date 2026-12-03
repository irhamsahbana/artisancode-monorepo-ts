import path from "node:path";

import { env } from "@/config/env";

const DIST_DIR = path.join(import.meta.dirname, "../dist");
const NO_CACHE = { "Cache-Control": "no-cache, no-store, must-revalidate" };
const IMMUTABLE = { "Cache-Control": "public, max-age=31536000, immutable" };

const server = Bun.serve({
  port: env.PORT,
  routes: {
    "/manifest.json": () =>
      new Response(Bun.file(`${import.meta.dirname}/manifest.json`), {
        headers: { "Content-Type": "application/json", ...NO_CACHE },
      }),
    "/service-worker.js": () =>
      new Response(Bun.file(`${import.meta.dirname}/service-worker.js`), {
        headers: {
          "Content-Type": "application/javascript",
          ...NO_CACHE,
        },
      }),
    "/logo.svg": () =>
      new Response(Bun.file(`${import.meta.dirname}/logo.svg`), {
        headers: NO_CACHE,
      }),
    "/favicon": () =>
      new Response(Bun.file(`${import.meta.dirname}/favicon.png`), {
        headers: { "Content-Type": "image/png", ...NO_CACHE },
      }),
    "/favicon.png": () =>
      new Response(Bun.file(`${import.meta.dirname}/favicon.png`), {
        headers: { "Content-Type": "image/png", ...NO_CACHE },
      }),
    "/wika-beton-logo.webp": () =>
      new Response(Bun.file(`${import.meta.dirname}/wika-beton-logo.webp`), {
        headers: { "Content-Type": "image/webp", ...NO_CACHE },
      }),
    "/apple-touch-icon.png": () =>
      new Response(Bun.file(`${import.meta.dirname}/apple-touch-icon.png`), {
        headers: { "Content-Type": "image/png", ...NO_CACHE },
      }),
    "/splash/:file": (req) =>
      new Response(
        Bun.file(`${import.meta.dirname}/splash/${req.params.file}`),
        { headers: NO_CACHE },
      ),

    // Proxy API requests to backend internal service so same-origin /api/* calls work
    "/api/*": async (req) => {
      try {
        const url = new URL(req.url);
        const targetUrl = new URL(
          url.pathname + url.search,
          env.INTERNAL_API_URL,
        );
        const headers = new Headers(req.headers);
        headers.set("host", new URL(env.INTERNAL_API_URL).host);
        return await fetch(targetUrl.toString(), {
          method: req.method,
          headers,
          body:
            req.method === "GET" || req.method === "HEAD"
              ? undefined
              : req.body,
          // @ts-expect-error Bun supports duplex streaming for request bodies
          duplex: "half",
        });
      } catch (err) {
        console.error("API proxy error:", err);
        return new Response(
          JSON.stringify({ success: false, message: "API proxy error" }),
          {
            status: 502,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    },

    // Vite build output (hashed assets + index.html), with SPA fallback for
    // client-side routes that don't correspond to a real file in dist.
    "/*": async (req) => {
      const url = new URL(req.url);
      const requested = url.pathname === "/" ? "/index.html" : url.pathname;
      const file = Bun.file(path.join(DIST_DIR, requested));
      if (await file.exists()) {
        // Only /assets/* is content-hashed by Vite; index.html and unhashed files stay no-cache
        return new Response(file, {
          headers: url.pathname.startsWith("/assets/") ? IMMUTABLE : NO_CACHE,
        });
      }
      return new Response(Bun.file(path.join(DIST_DIR, "index.html")), {
        headers: NO_CACHE,
      });
    },
  },
});

console.log(`🚀 Server running at ${server.url}`);
