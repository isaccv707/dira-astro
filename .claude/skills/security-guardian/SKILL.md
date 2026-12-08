---
name: security-guardian
description: Security checklist for dira-astro (public Astro SSR site + React islands). Load it BEFORE writing or reviewing any change that touches src/middleware.ts, cookies (dyra_branch_id), apiGet/getOneResource or any URL built from params/slugs/cookies, server-side caches, set:html / JSON-LD / inline scripts, hrefs or images coming from the backend, public forms (quoter, reviews, contact), third-party scripts (GTM/gtag) or iframes, env vars (PUBLIC_*), security headers, or dependencies. Also use it to audit existing code ("is this secure?", "security review").
---

# security-guardian — dira-astro

The site is public and server-rendered: every request parameter, cookie and slug is
attacker-controlled, and the Node server is shared by all visitors. Rules from the
December 2026 audit (findings and backlog in `../SECURITY.md`). When reviewing, report
each violation as `[SEVERITY] file:line — problem → fix`. Also run `/security-review`.

## 1. Untrusted input on the server

- `dyra_branch_id` is validated as a UUID in `src/middleware.ts`; anything else falls
  back to `DEFAULT_BRANCH_ID`. Any new cookie/header/query value used on the server
  gets the same treatment (validate format, fall back).
- Building backend URLs: `encodeURIComponent` every path segment
  (`/branches/${encodeURIComponent(id)}`, `getOneResource`) and `searchParams.set`
  for query values. Never concatenate raw params into a path.
- Server caches (`createTtlCache`) are bounded LRU (500 entries). Never create an
  unbounded `Map` keyed by request input.

## 2. XSS

- `set:html` only with constants or `JSON.stringify(data).replace(/</g, "\\u003c")`
  (JSON-LD). Never with backend/admin text. No `dangerouslySetInnerHTML`,
  `innerHTML`, `eval`.
- Text from the backend renders with `{value}` (escaped). Blog content is structured
  blocks, not HTML — keep it that way.
- **Every href that comes from the backend** (banners `linkUrl`, branch `urlResults`,
  CTA links…) goes through `safeHref()` (`src/utils/safeUrl.ts`): Astro does NOT block
  `javascript:` URLs.
- `target="_blank"` → `rel="noopener noreferrer"`.

## 3. Headers and third parties

- `src/middleware.ts` sets `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`,
  `Referrer-Policy`, `Permissions-Policy` and HSTS (prod). Don't remove them; new
  pages inherit them automatically.
- A full script CSP is pending (needs hashes for GTM/gtag + Astro island scripts;
  planned with the Astro upgrade). Until then: **no new inline scripts or external
  script origins** without review. GTM container access = script execution on the
  site — keep its users minimal.
- Map iframes: built with `encodeURIComponent`; prefer
  `referrerPolicy="strict-origin-when-cross-origin"`.

## 4. Public forms

- Every form that POSTs to the backend has: Yup validation mirroring the backend DTO
  limits, a hidden honeypot `website` input (off-screen, `tabIndex={-1}`), a friendly
  message on **429**, and shows backend `message` (Spanish, user-safe) on 400.
- Never send prices the backend should trust: the quoter sends catalog study ids;
  the backend prices them and rejects custom items on the public route.

## 5. Cookies and client storage

- `dyra_branch_id` is not a secret (set by JS, so no `HttpOnly`), but it is
  `SameSite=Lax` and `Secure` on https. Never store tokens or personal data in cookies
  or `localStorage`.

## 6. Environment

- Every `PUBLIC_*` var ships in the client bundle: no secrets. Analytics IDs
  (GTM/Ads) are public by design. Remove unused vars from `.env`.

## 7. Errors and logs

- No stack traces to users (no custom 500 page leaking details). `console.error` only
  with error objects — never personal data from forms.

## 8. Dependencies

- CI runs `pnpm audit --prod --audit-level high`, **temporarily non-blocking** until the
  Astro 5→7 / `@astrojs/node` 9→11 / swiper 11→12 upgrades land (see `../SECURITY.md`).
  Then remove `continue-on-error`. Dependabot opens weekly PRs to `dev`.
- `allowBuilds` in `pnpm-workspace.yaml` stays restrictive.

## Review output format

```
[SEVERITY] file:line — what is wrong → concrete fix
```
