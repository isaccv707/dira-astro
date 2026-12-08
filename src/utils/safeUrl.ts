/**
 * Hrefs that come from the backend (banners, branch "results" URL…) are
 * editable from the admin panel. Astro does not block `javascript:` URLs, so
 * every external href goes through here: only site-relative paths and
 * http(s)/mailto/tel are allowed; anything else becomes `fallback`.
 */
const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function safeHref(
  value: string | null | undefined,
  fallback: string | undefined = undefined,
): string | undefined {
  const raw = value?.trim();
  if (!raw) return fallback;
  // Site-relative path, but not protocol-relative ("//evil.com") or "/\evil".
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")) {
    return raw;
  }
  try {
    const url = new URL(raw);
    return SAFE_PROTOCOLS.has(url.protocol) ? url.toString() : fallback;
  } catch {
    return fallback;
  }
}
