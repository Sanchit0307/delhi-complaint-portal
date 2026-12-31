# Phase 2, Step 5A — Final Architecture Audit

**Project:** Delhi NCR Complaint Portal  
**Date:** 2026-12-31  
**Scope:** Audit only — no source code, configuration, existing docs, or dependencies were modified.  
**Git working-tree status at audit time (`git status --short`):** clean (no uncommitted modifications or untracked files).

---

## 1. Final Project Architecture Tree

```text
delhi-complaint-portal/
├── app/
│   ├── api/generate-letter/
│   │   └── route.ts                          # 247 lines — Thin HTTP orchestrator (POST, Node.js runtime)
│   ├── globals.css                           #  88 lines — Tailwind + Devanagari fallback + A4 @media print CSS
│   ├── layout.tsx                            #  33 lines — Server Component root (Inter + Noto_Sans_Devanagari)
│   └── page.tsx                              # 230 lines — Client Component wizard orchestrator
├── components/
│   ├── printable-letter.tsx                  #  38 lines — Dedicated hidden A4 print view
│   └── wizard/
│       ├── department-step.tsx               # 103 lines — Step 1 department grid + getIcon()
│       ├── details-step.tsx                  # 134 lines — Step 2 controlled citizen/complaint form
│       ├── generated-letter-step.tsx         #  89 lines — Step 3 loading spinner + editable letter textarea
│       ├── progress-indicator.tsx            #  53 lines — 4-step tracker & animated progress bar
│       ├── share-export-step.tsx             # 192 lines — Step 4 summary, disclaimer, WhatsApp/Email/Copy/PDF
│       └── wizard-header.tsx                 #  37 lines — Sticky header + EN/HI toggle
├── lib/
│   ├── ai/
│   │   ├── fallback-letter.ts                # 107 lines — Pure EN/HI fallback templates + toTitleCase()
│   │   └── gemini.ts                         # 507 lines — server-only Gemini SDK, prompt, timeout/retry, logger
│   ├── validation/
│   │   └── complaint-schema.ts               #  51 lines — Pure Zod validation schema + ComplaintInput type
│   ├── constants.ts                          # 161 lines — Shared DEPARTMENTS, DISCLAIMER, UI_TRANSLATIONS
│   └── rate-limit.ts                         #  79 lines — server-only Upstash Redis limiter, IP & headers
├── docs/architecture/
│   ├── phase-2-step-2a-audit.md              # 160 lines
│   └── phase-2-step-4a-dependency-audit.md   # 134 lines
├── .env.example                              #   3 lines — Empty placeholders (tracked by Git)
├── .gitignore                                #  27 lines — Ignores .env* except !.env.example
├── next.config.ts                            #   7 lines
├── package.json                              #  31 lines (9 runtime deps, 7 devDeps)
├── package-lock.json                         # 2,702 lines
├── postcss.config.mjs                        #   9 lines
├── README.md                                 #  89 lines (out of date — see Technical Debt)
├── tailwind.config.ts                        #  18 lines
├── tsconfig.json                             #  41 lines (strict: true)
├── tsconfig.tsbuildinfo                      # Build cache (tracked)
└── [LEGACY — not served by Next.js]
    ├── index.html                            # 483 lines
    ├── script.js                             # 1,045 lines
    └── style.css                             # 1,328 lines
```

**Overall structure assessment:** Logical, clean, shallow, and maintainable. Every active module has a single clear responsibility; dead Next.js duplicates and 6 unused runtime dependencies have been removed. The only clutter remaining at root is the intentionally retained legacy static v1 prototype (`index.html`, `script.js`, `style.css`).

---

## 2. Frontend Architecture Assessment

- **Component responsibilities:** Well balanced (`37–192` lines each). `app/page.tsx` dropped from `665` → `230` lines and cleanly orchestrates state, API submission, and step switching.
- **State ownership:** Shared wizard state (`lang`, `step`, `selectedDept`, form fields, `loading`, `letterText`) lives in `app/page.tsx`. Step-local `copied` state and export/print handlers live in `components/wizard/share-export-step.tsx`. No Context API, Redux/Zustand, or premature custom hook was introduced.
- **Props & callbacks:** Strictly typed across all 7 components with zero circular imports.
- **Minor repetition:** `type Translations = (typeof UI_TRANSLATIONS)["en"];` is repeated across all 6 files under `components/wizard/`. `app/page.tsx` also retains a separate inline client fallback template alongside `lib/ai/fallback-letter.ts`.
- **Client/server boundaries:** Clean. Only `app/page.tsx` and `components/wizard/share-export-step.tsx` declare `"use client"`; `app/layout.tsx` remains a Server Component; no component imports any `server-only`, `lib/ai/*`, `lib/rate-limit`, or `lib/validation/*` module.
- **UX & accessibility gaps (pre-existing):**
  - Clickable `<div>` department cards in `components/wizard/department-step.tsx` (not keyboard-accessible `<button>` elements).
  - Form `<label>` elements lack `htmlFor` / input `id` associations in `components/wizard/details-step.tsx`.
  - Client validation uses browser `alert()` instead of inline field errors.
  - `handleGenerateLetter()` ignores `res.ok`, `data.isFallback`, `data.message`, `429`, and `503` — users silently see a fallback template without knowing whether Gemini ran or rate limiting hit.
  - `handleReset()` does not reset `urgency` back to `"Normal"`.
  - Step 1 `dept.category` and Step 4 contact summary/subtitles remain hardcoded English when `lang === "hi"`, and `<html lang="en">` does not update to `hi`.
  - `handleCopyText()` sets `copied = true` without awaiting `navigator.clipboard.writeText()` or catching rejection.

---

## 3. Backend Architecture Assessment

- **Separation of responsibilities:** Strong. `app/api/generate-letter/route.ts` (`247` lines, down from `967`) is purely HTTP transport (`export const runtime = 'nodejs'`, `X-Request-Id`, 32 KB streaming body cap, response assembly). Validation, rate limiting, fallback templates, and Gemini orchestration each live in dedicated, cohesive modules.
- **Dependency direction (strictly acyclic DAG):**
  ```text
  app/api/generate-letter/route.ts
    ├── lib/rate-limit.ts                   (server-only)
    ├── lib/validation/complaint-schema.ts ──> lib/constants.ts
    ├── lib/ai/fallback-letter.ts           (pure)
    └── lib/ai/gemini.ts                    (server-only)
          ├── ./fallback-letter             (toTitleCase)
          └── type ../validation/complaint-schema (ComplaintInput)
  ```
- **Execution order:** `requestId` → `getRatelimit()` → `ratelimit.limit()` → 32 KB body cap → JSON parse → Zod validation → `buildComplaintPrompt()` + `generateLetterWithGemini()` → single `generateFallbackLetter()` → response with headers.
- **Error handling & reliability:** Fail-closed `503` on missing/failing Upstash Redis; `429` with `Retry-After` and `X-RateLimit-*`; `413` on oversized bodies; `400` with structured Zod errors; typed Gemini error classification; `20 s` overall / `8 s` per-attempt timeout; max `2` retries with exponential backoff + jitter; SDK hidden retries disabled (`retryOptions: { attempts: 1 }`); single fallback execution.
- **Security boundaries:** `import 'server-only';` protects both `lib/ai/gemini.ts` and `lib/rate-limit.ts` at compile time. Logs emit only safe structured metadata (`requestId`, `event`, `model`, `attempt`, `category`, `status`, `durationMs`, `retryDelayMs`) — never secrets or PII.

---

## 4. Dependency & Configuration Assessment

- **`package.json`:** Lean (`9` runtime dependencies, `7` devDependencies). `@google/genai` is pinned to `"^2.21.0"` (`2.21.0` installed). `server-only` (`0.0.1`) is installed.
- **`npm audit` findings (verified read-only):** `6` vulnerabilities (`1 critical`, `3 high`, `2 moderate`), all reporting `fixAvailable`:
  - `next` — **critical** (DIRECT)
  - `sharp` — **high** (transitive)
  - `source-map-js` — **high** (transitive)
  - `ws` — **high** (transitive)
  - `postcss-selector-parser` — **moderate** (transitive)
  - `semver` — **moderate** (transitive)
- **`scripts.lint`:** `"lint": "next lint"` is **broken** in Next.js `16.3.6` (command removed from CLI; no ESLint config exists).
- **`tsconfig.json` / `next.config.ts` / `tailwind.config.ts` / `postcss.config.mjs`:** All clean and accurate; no stale `./pages` glob remains.
- **`.gitignore` / `.env.example`:** Properly ignores `.env*` while allowing `!.env.example`; `.env.example` holds empty placeholders only and is trackable by Git.

---

## 5. Technical Debt Register

| Severity | Issue | Exact Location | Why It Matters | Recommended Solution | Timing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Critical** | `next` has a reported critical vulnerability (plus 3 high, 2 moderate transitive vulns: `sharp`, `source-map-js`, `ws`, `postcss-selector-parser`, `semver`) | `package.json`, `package-lock.json` | Exposure to known CVEs in the framework and runtime deps | Run `npm audit` to inspect advisories and apply targeted non-breaking upgrades (test thoroughly after upgrading `next`) | **Immediate** |
| **High** | Frontend swallows `res.ok`, `isFallback`, `429`, `503`, and `400` errors into silent client fallback | `app/page.tsx` (`handleGenerateLetter`) | Users cannot tell when AI failed, rate limiting triggered, or Redis is down; hides real validation/server feedback | Check `res.ok`; show distinct user-friendly notices for `429`, `503`, `400`, and `isFallback: true` (using the API's safe `message`) | **Next phase** |
| **High** | No automated test suite committed to repo & `npm run lint` is broken | `package.json:9`, repo root | Refactors rely on manual checks and scratch scripts; CI cannot catch regressions | Add Vitest (or Node test runner) unit/integration tests for schema, fallback, rate-limit, and Gemini logic; configure ESLint CLI + fix `scripts.lint` | **Next phase** |
| **High** | Live Upstash Redis, Gemini API, and real browser PDF printing not yet verified | `lib/rate-limit.ts`, `lib/ai/gemini.ts`, `components/printable-letter.tsx` | All backend tests used local mock HTTP servers; print layout has not been visually checked in a browser | Configure `.env.local` / Vercel env vars, test live Gemini (EN + HI), live Upstash `429`, and browser print-to-PDF (EN + HI, single/multi-page) | **Immediate (before release)** |
| **Medium** | Officer-specific Delhi Police email & conflicting legacy contacts | `lib/constants.ts:48` (`cp.sanjayarora@delhipolice.gov.in`) | Individual officer emails go stale when personnel rotate; "Send via Gmail" uses `mailto:` (OS default app) | Replace with official generic grievance contact/portal URL and relabel "Open Email App" | **Next phase** |
| **Medium** | Accessibility gaps & browser `alert()` validation | `components/wizard/department-step.tsx`, `components/wizard/details-step.tsx` | Keyboard/screen-reader users cannot select departments or associate labels; `alert()` is poor mobile UX | Use `<button>` cards, add `htmlFor`/`id` pairs, replace `alert()` with inline validation & character counter (`3000` max) | **Next phase** |
| **Medium** | Incomplete Hindi UI & static `<html lang="en">` | `components/wizard/department-step.tsx`, `components/wizard/share-export-step.tsx`, `app/layout.tsx` | English text leaks into Hindi mode; screen readers/print line-height miss Hindi script if toggle differs | Move remaining strings to `UI_TRANSLATIONS`; sync `document.documentElement.lang`; detect Devanagari script for printable line-height | **Next phase** |
| **Medium** | `CANDIDATE_MODELS` includes legacy `1.5` models; hardcoded `DEL-2026-` / `08921` | `lib/ai/gemini.ts`, `lib/ai/fallback-letter.ts` | Retired models waste latency/404 calls; static ref code looks identical for every fallback letter | Verify current active Gemini models; compute year dynamically with `new Date().getFullYear()` | **Deferred / Next phase** |
| **Low** | `handleReset()` doesn't reset `urgency`; `handleCopyText()` ignores clipboard failures | `app/page.tsx`, `components/wizard/share-export-step.tsx` | Stale priority persists across complaints; "Copied!" displays even if clipboard permission fails | Reset `urgency` to `"Normal"`; `await` + `try/catch` clipboard call | **Deferred** |
| **Low** | Duplicate `Translations` type alias & duplicate client fallback template | `components/wizard/*.tsx`, `app/page.tsx` | Minor maintenance duplication | Export `Translations` from `lib/constants.ts`; decide whether client fallback should stay for offline-only failures | **Deferred** |
| **Low** | `toTitleCase()` mangles acronyms & hyphens; `README.md` drift | `lib/ai/fallback-letter.ts`, `README.md` | `"NCR"` → `"Ncr"`; README still cites Next.js 15, `@react-pdf/renderer`, and two Vercel URLs | Update README to match actual architecture; refine `toTitleCase()` if needed | **Deferred** |
| **Low** | Legacy unserved prototype files & tracked `tsconfig.tsbuildinfo` | `index.html`, `script.js`, `style.css`, `tsconfig.tsbuildinfo` | Legacy `script.js` has DOM XSS `innerHTML` patterns if ever hosted; `tsbuildinfo` dirties `git status` on every `tsc` | Archive/remove legacy files once no longer needed for reference; untrack and ignore `tsconfig.tsbuildinfo` | **Deferred** |

---

## 6. Security Assessment

### Verified Strengths
- Server-only secrets (`GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), zero `NEXT_PUBLIC_` prefixes, zero hardcoded credentials, zero tracked `.env*` files.
- Compile-time `server-only` guards on `lib/ai/gemini.ts` and `lib/rate-limit.ts`.
- 32 KB streaming body cap (`413`), strict Zod validation (`400`), static `SYSTEM_INSTRUCTION` with delimited `<user_submission>` prompt + tag stripping.
- Distributed per-IP sliding-window rate limit (`10` / `60 s`) using Vercel edge-managed headers validated with `node:net`'s `isIP()`, failing closed (`503`).
- Privacy-safe structured logs (no PII, secrets, or raw SDK errors returned or logged).
- No `dangerouslySetInnerHTML` in the Next.js app.

### Residual Risks
- **Known `npm audit` CVEs** (`next` critical, `sharp`/`source-map-js`/`ws` high, `postcss-selector-parser`/`semver` moderate) — review and patch promptly.
- **Prompt injection** is mitigated, not eliminated (inherent LLM limitation).
- **`Retry-After` HTTP header** is dropped by `@google/genai` `2.21.0`'s `ApiError` (only `RetryInfo.retryDelay` in the JSON body is parsed).
- **IPv6 `/64` rotation** and lack of bot/CAPTCHA protection on a public endpoint.
- **Legacy `script.js`** contains `innerHTML` XSS patterns (only a risk if those unserved root files are ever hosted).
- **`Content-Type: application/json`** is not explicitly enforced on `POST /api/generate-letter`.

---

## 7. Functional Verification Summary

> **Verification distinction:** All API, rate-limiting, and Gemini failure-mode tests were executed against **local mock HTTP servers**. No live external Upstash Redis, live Google Gemini API, or manual browser print-to-PDF checks have been performed yet.

| Feature | Code / Build / Mock Verification | Live External / Browser Verification |
| :--- | :--- | :--- |
| 4-step wizard & EN/HI switching | Verified via `npx tsc --noEmit` & `npm run build` | Manual browser walkthrough **pending** |
| Request validation (Zod + 32 KB cap) | Verified via mock tests (`400`/`413`; 31-case script passed pre-Step 3, core case re-passed post-Step 4C) | — |
| Upstash rate limiting (`10 / 60 s`, `429`, `503`) | Verified against **local mock Upstash REST server** (`8/8` passed post-Step 4C) | **Pending live Upstash Redis** |
| Gemini retry, timeout, classification & safe logs | Verified against **local mock Gemini HTTP server** via `GOOGLE_GEMINI_BASE_URL` (`12/12` passed post-Step 4C) | **Pending live Gemini API** |
| Fallback generation (server & client) | Server fallback verified via mock tests; client fallback code preserved intact | **Pending live check** |
| PDF export (`@media print` + `Noto Sans Devanagari`) | Build verified; DOM/CSS classes verified | **Pending manual browser print preview (EN + HI)** |
| Copy, WhatsApp & Email sharing | Code preserved intact during refactor | Manual browser check **pending** |
| `server-only` protection | Verified (`next build` passed; no client imports) | — |

---

## 8. Recommended Phase 3 Development Plan

1. **Patch dependencies (`npm audit`):** Inspect and upgrade `next` and affected transitive packages to resolve the critical/high advisories, then re-run `npx tsc --noEmit`, `npm run build`, and mock API tests.
2. **Real-environment smoke test:** Configure `.env.local` and Vercel env vars (`GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), verify live EN/HI Gemini generation, live Upstash `429` enforcement, and browser PDF printing (EN + HI, single-page and multi-page).
3. **UX & reliability polish:** Surface `429`/`503`/`400` and `isFallback` messages clearly in the UI; fix accessibility (`<button>` cards, `htmlFor`/`id`, inline validation + `3000`-char counter); fix Hindi text leaks, `handleReset()` `urgency`, and clipboard error handling; update department emails and `README.md`.
4. **Testing & CI foundation:** Commit automated unit/API tests (Vitest) + ESLint config (replacing broken `next lint`) + GitHub Actions CI workflow.
