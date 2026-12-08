import { defineMiddleware } from "astro:middleware";
import { setServerBranchIdResolver } from "./stores/branchStore";
import { runWithBranchId, getCurrentBranchId } from "./server/branchContext";
import { DEFAULT_BRANCH_ID } from "./constants/site";

setServerBranchIdResolver(getCurrentBranchId);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Baseline security headers for every response. A script-src CSP is not set
 * yet (GTM + Astro inline island scripts need hashes; planned with the Astro
 * upgrade), but these directives don't touch scripts and are always safe.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy":
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

export const onRequest = defineMiddleware(async (context, next) => {
  // Crawlers and first-time visitors carry no branch cookie; fall back to
  // the default branch so branch-scoped pages (e.g. /study/*) still render.
  // The cookie is client-controlled and ends up in backend URLs and cache
  // keys: anything that isn't a UUID is ignored.
  const cookieBranchId = context.cookies.get("dyra_branch_id")?.value;
  const branchId =
    cookieBranchId && UUID_RE.test(cookieBranchId)
      ? cookieBranchId
      : DEFAULT_BRANCH_ID;
  const response = await runWithBranchId(branchId, () => next());

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  if (context.url.protocol === "https:" || import.meta.env.PROD) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }

  // Pages render prices and data for the cookie's branch: never let a
  // browser or proxy reuse one rendered for a different branch.
  if (response.headers.get("content-type")?.includes("text/html")) {
    if (!response.headers.has("Cache-Control")) {
      response.headers.set("Cache-Control", "private, no-cache");
    }
    response.headers.append("Vary", "Cookie");
  }
  return response;
});
