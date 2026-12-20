import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { SITE_DOMAIN } from "./config/site";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => ((m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry)),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  response: Response,
  request: Request,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  const captured = consumeLastCapturedError();
  // The client disconnected mid-render (navigation/reload). Not an app error.
  if (request.signal.aborted || isClientAbort(captured)) {
    return new Response(null, { status: 499 });
  }

  console.error(captured ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

function isClientAbort(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; message?: unknown; cause?: unknown };
  if (err.code === "ECONNRESET" || err.code === "ABORT_ERR") return true;
  if (typeof err.message === "string" && /^aborted$/i.test(err.message)) return true;
  return err.cause ? isClientAbort(err.cause) : false;
}

/**
 * Send visitors on www or the old free workers.dev address to the main domain.
 * Only page views (GET/HEAD) outside /api are moved, so scheduled jobs and
 * webhooks that still call an old address keep working.
 */
function canonicalRedirect(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  const host = url.hostname;
  if (host === SITE_DOMAIN || host === "localhost" || host === "127.0.0.1") return null;
  if (url.pathname.startsWith("/api/")) return null;
  if (host === `www.${SITE_DOMAIN}` || host.endsWith(".workers.dev")) {
    return Response.redirect(`https://${SITE_DOMAIN}${url.pathname}${url.search}`, 301);
  }
  return null;
}

/**
 * Edge page cache. Public pages are the same for every visitor, so the HTML is
 * kept in Cloudflare's cache next to the visitor and served in milliseconds.
 * A copy older than FRESH_SECONDS is still served at once while a fresh one is
 * rendered in the background, so admin changes show up within about a minute.
 */
const FRESH_SECONDS = 60;
const KEEP_SECONDS = 24 * 60 * 60;
const NO_CACHE_PREFIXES = [
  "/admin", "/api", "/_serverFn", "/booking", "/tip", "/guide/", "/invoice", "/trip",
  "/unsubscribe", "/email", "/lovable", "/mcp", "/robots", "/sitemap", "/assets", "/photos",
];
const IGNORED_PARAMS = /^(utm_|gclid$|fbclid$|msclkid$|ref$|_gl$)/;

let releaseId: string | null = null;
/** Current deploy's id: cached pages from an older release are never reused. */
async function currentRelease() {
  if (releaseId !== null) return releaseId;
  try {
    const mod = "cloudflare:workers";
    const { env } = (await import(/* @vite-ignore */ mod)) as { env: Record<string, any> };
    releaseId = String(env["CF_VERSION"]?.id ?? "");
  } catch {
    releaseId = "";
  }
  return releaseId;
}

function pageCacheKey(request: Request, release = ""): Request | null {
  if (request.method !== "GET") return null;
  const url = new URL(request.url);
  if (url.hostname !== SITE_DOMAIN) return null;
  if (NO_CACHE_PREFIXES.some((p) => url.pathname.startsWith(p))) return null;
  if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (IGNORED_PARAMS.test(key)) url.searchParams.delete(key);
    else return null; // pages with real query parameters are rendered live
  }
  if (request.headers.get("authorization")) return null;
  const accept = request.headers.get("accept") ?? "";
  if (accept && !accept.includes("text/html") && !accept.includes("*/*")) return null;
  url.hash = "";
  if (release) url.searchParams.set("__release", release);
  return new Request(url.toString(), { method: "GET" });
}

type WaitCtx = { waitUntil?: (p: Promise<unknown>) => void };

/** Let background work finish after the response has been sent. */
async function keepAlive(request: Request, ctx: unknown, work: Promise<unknown>) {
  // The server wrapper puts waitUntil on the request itself.
  const fromRequest = (request as unknown as WaitCtx).waitUntil;
  if (typeof fromRequest === "function") return fromRequest(work);
  const own = (ctx as WaitCtx | undefined)?.waitUntil;
  if (own) return own.call(ctx, work);
  try {
    const specifier = "cloudflare:workers";
    const mod = (await import(/* @vite-ignore */ specifier)) as unknown as {
      waitUntil?: (p: Promise<unknown>) => void;
    };
    if (mod.waitUntil) return mod.waitUntil(work);
  } catch {
    /* not running on Cloudflare (local dev) */
  }
  console.warn("background refresh skipped: no waitUntil");
}

async function renderAndStore(
  request: Request,
  key: Request,
  render: () => Promise<Response>,
): Promise<Response> {
  const response = await render();
  if (
    response.status === 200 &&
    (response.headers.get("content-type") ?? "").includes("text/html") &&
    !response.headers.has("set-cookie")
  ) {
    const body = await response.arrayBuffer();
    const headers = new Headers(response.headers);
    headers.set("cache-control", `public, max-age=${KEEP_SECONDS}`);
    headers.set("x-rendered-at", String(Date.now()));
    const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    if (cache) {
      try {
        await cache.put(key, new Response(body, { status: 200, headers }));
      } catch {
        /* caching is best effort */
      }
    }
    const out = new Headers(response.headers);
    out.set("cache-control", "public, max-age=0, must-revalidate");
    out.set("x-page-cache", "MISS");
    return new Response(body, { status: 200, headers: out });
  }
  return response;
}

async function servePage(
  request: Request,
  ctx: unknown,
  render: () => Promise<Response>,
): Promise<Response> {
  const key = pageCacheKey(request, await currentRelease());
  const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  if (!key || !cache) return render();
  let hit: Response | undefined;
  try {
    hit = await cache.match(key);
  } catch {
    hit = undefined;
  }
  if (!hit) return renderAndStore(request, key, render);
  const age = (Date.now() - Number(hit.headers.get("x-rendered-at") ?? 0)) / 1000;
  if (age > FRESH_SECONDS) {
    const refresh = renderAndStore(request, key, render)
      .then((r) => {
        if (r.headers.get("x-page-cache") !== "MISS") console.warn("page refresh not stored", key.url, r.status);
      })
      .catch((e) => console.error("page refresh failed", key.url, e));
    await keepAlive(request, ctx, refresh);
  }
  const headers = new Headers(hit.headers);
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  headers.set("x-page-cache", age > FRESH_SECONDS ? "STALE" : "HIT");
  headers.delete("x-rendered-at");
  return new Response(hit.body, { status: 200, headers });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const redirect = canonicalRedirect(request);
    if (redirect) return redirect;
    try {
      return await servePage(request, ctx, async () => {
        const handler = await getServerEntry();
        // A fresh request, so a background refresh isn't cancelled when the
        // visitor who triggered it has already received the cached page.
        const fresh = new Request(request.url, { method: request.method, headers: request.headers });
        const response = await handler.fetch(request.method === "GET" ? fresh : request, env, ctx);
        return await normalizeCatastrophicSsrResponse(response, request);
      });
    } catch (error) {
      if (request.signal.aborted || isClientAbort(error)) {
        return new Response(null, { status: 499 });
      }
      console.error(error);
      return brandedErrorResponse();
    }
  },
};

