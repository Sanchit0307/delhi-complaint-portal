# Phase 2, Step 4A — Dependency & Server/Client Boundary Audit

**Project:** Delhi NCR Complaint Portal  
**Date:** 2026-12-31  
**Scope:** Audit only — no source files, `package.json`, or `package-lock.json` were modified, and no dependencies were installed or uninstalled.  
**Git working-tree status at audit time (`git status --short`):** clean (no uncommitted modifications or untracked files).

---

## 1. Verified Dependency Usage Table

Verified against `package.json`, all source files in `app/`, `components/`, and `lib/`, and the dependency graph in `package-lock.json`.

### Runtime Dependencies (`dependencies`)

| Package | Spec / Installed | Direct Imports in Active App | Indirect Parents in `package-lock.json` | Safe to Remove? | Impact of Removal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `@google/genai` | `"latest"` / `2.21.0` | `lib/ai/gemini.ts:1` | None | **No** | Breaks Gemini letter generation |
| `@upstash/ratelimit` | `^2.2.4` / `2.2.4` | `lib/rate-limit.ts:1` | None | **No** | Breaks rate limiting |
| `@upstash/redis` | `^1.41.1` / `1.41.1` | `lib/rate-limit.ts:2` | `@upstash/core-analytics` (dep), `@upstash/ratelimit` (peer) | **No** | Breaks Upstash Redis client & peer dep |
| `lucide-react` | `^0.475.0` / `0.475.0` | `app/page.tsx` + all 6 files in `components/wizard/` | None | **No** | Breaks all UI icons |
| `next` | `^16.3.6` / `16.3.6` | Framework (`app/`, `next.config.ts`) | None | **No** | Core framework |
| `react` | `^19.0.0` / `19.2.8` | `app/page.tsx`, `components/wizard/share-export-step.tsx`, JSX | Multiple peer deps | **No** | Core runtime |
| `react-dom` | `^19.0.0` / `19.2.8` | Required by Next.js | `next` (peer), Radix (peer) | **No** | Core runtime |
| `zod` | `^4.6.7` / `4.6.7` | `lib/validation/complaint-schema.ts:1` | None | **No** | Breaks API input validation |
| `@react-pdf/renderer` | `^4.1.0` / `4.9.0` | **None** | None | **Yes** | None (only used by deleted `pdf-document.tsx` / `multi-step-form.tsx`) |
| `@radix-ui/react-label` | `^2.1.2` / `2.1.15` | **None** | None | **Yes** | None (only used by deleted `components/ui/label.tsx`) |
| `@radix-ui/react-slot` | `^1.1.2` / `1.3.3` | **None** | `@radix-ui/react-primitive` *(pulled in only by `@radix-ui/react-label`)* | **Yes** (together with `@radix-ui/react-label`) | None (only used by deleted `components/ui/button.tsx`) |
| `class-variance-authority` | `^0.7.1` / `0.7.1` | **None** | None | **Yes** | None (only used by deleted `button.tsx` & `label.tsx`) |
| `clsx` | `^2.1.1` / `2.1.1` | **None** | `class-variance-authority` (dep) | **Yes** (together with `class-variance-authority`) | None (only used by deleted `lib/utils.ts`) |
| `tailwind-merge` | `^3.0.1` / `3.6.0` | **None** | None | **Yes** | None (only used by deleted `lib/utils.ts`) |

**Note on `html2pdf.js`:** `html2pdf.js` is **not** in `package.json`, `package-lock.json`, or `node_modules`. It only appears as a CDN `<script>` tag in legacy unserved `index.html:17–18`, a comment in `script.js:4`, and prose in `README.md:74`.

**Note on `server-only`:** `server-only` is **not** currently installed.

### Dev Dependencies (`devDependencies`)

| Package | Spec / Installed | Used By | Safe to Remove? |
| :--- | :--- | :--- | :--- |
| `@types/node` | `^22.0.0` / `22.20.1` | TypeScript (`node:crypto`, `node:net`, `process`) | **No** |
| `@types/react` | `^19.0.0` / `19.2.18` | TypeScript JSX & React types | **No** |
| `@types/react-dom` | `^19.0.0` / `19.2.7` | TypeScript ReactDOM types | **No** |
| `autoprefixer` | `^10.5.5` / `10.5.5` | `postcss.config.mjs` | **No** |
| `postcss` | `^8.4.49` / `8.5.28` | Tailwind CSS build pipeline | **No** |
| `tailwindcss` | `^3.4.17` / `3.4.19` | `postcss.config.mjs`, `tailwind.config.ts`, `app/globals.css` | **No** |
| `typescript` | `^5.7.0` / `5.9.3` | `next build`, `npx tsc --noEmit` | **No** |

---

## 2. Verified Unused Dependency Candidates (6 Runtime Packages)

All 6 became unused after Phase 2, Step 1 removed `components/ui/*`, `components/pdf-document.tsx`, `components/wizard/multi-step-form.tsx`, and `lib/utils.ts`:

1. `@react-pdf/renderer` (`^4.1.0` / installed `4.9.0`)
2. `@radix-ui/react-label` (`^2.1.2` / installed `2.1.15`)
3. `@radix-ui/react-slot` (`^1.1.2` / installed `1.3.3`)
4. `class-variance-authority` (`^0.7.1` / installed `0.7.1`)
5. `clsx` (`^2.1.1` / installed `2.1.1`)
6. `tailwind-merge` (`^3.0.1` / installed `3.6.0`)

Removing all 6 together cleanly removes them (and orphaned transitive dependencies such as `@radix-ui/react-primitive`) with no effect on the active Next.js build or runtime.

---

## 3. Server / Client Boundary Findings (Verified)

- **Explicit `"use client"` roots:** `app/page.tsx` and `components/wizard/share-export-step.tsx`.
- **Current boundary status:** **Clean.** Zero Client Components or files under `components/` import `lib/rate-limit.ts`, `lib/ai/gemini.ts`, `lib/ai/fallback-letter.ts`, `lib/validation/complaint-schema.ts`, or any `node:*` built-in.
- **Accidental import risk:**
  - `lib/rate-limit.ts` imports `node:net`, so accidentally importing it into a Client Component would fail the build immediately.
  - **`lib/ai/gemini.ts` carries higher risk:** `@google/genai` publishes a **browser** export (`dist/web/index.mjs`) in `node_modules/@google/genai/package.json`, so accidentally importing `lib/ai/gemini.ts` into a Client Component would **not** fail with a Node built-in error — Next.js could silently bundle `SYSTEM_INSTRUCTION`, retry logic, and the SDK into client JS.
- **Assessment of `server-only` (Optional Recommendation):** Adding `server-only` and placing `import 'server-only';` at the top of `lib/ai/gemini.ts` and `lib/rate-limit.ts` is justified as a low-effort compile-time guardrail.

---

## 4. Import & Code Quality Findings (Verified)

- **Unused imports:** **None** in `app/`, `components/`, or `lib/` (the unnecessary default `import React` was already removed during the Step 2 refactor).
- **Duplicated type alias:** `type Translations = (typeof UI_TRANSLATIONS)["en"];` is repeated across all **6** files in `components/wizard/`. *(Optional cleanup: export `Translations` once from `lib/constants.ts`.)*
- **Exports only used inside their own module** *(harmless; useful for future unit tests, not bugs)*:
  - `lib/ai/gemini.ts`: `SYSTEM_INSTRUCTION`, `CANDIDATE_MODELS`, `GEMINI_OVERALL_TIMEOUT_MS`, `GEMINI_PER_ATTEMPT_TIMEOUT_MS`, `GEMINI_MAX_RETRIES`, `GEMINI_INITIAL_BACKOFF_MS`, `GEMINI_MAX_BACKOFF_MS`, `GeminiErrorCategory`, `ClassifiedGeminiError`, `GeminiGenerationResult`.
  - `lib/rate-limit.ts`: `RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW`, `RATE_LIMIT_PREFIX`.
  - `lib/validation/complaint-schema.ts`: `DEPARTMENT_SHORT_NAMES`, `URGENCY_LEVELS`, `SUPPORTED_LANGUAGES`, `PHONE_PATTERN`, `optionalPhoneSchema`.
- **Duplicate fallback template:** `app/page.tsx` still contains its inline client-side emergency fallback alongside `lib/ai/fallback-letter.ts`.
- **Legacy dead files in root (intentionally retained per earlier decision):** `index.html`, `script.js`, `style.css` (not served by Next.js).

---

## 5. Configuration Audit (Verified)

| File | Verified Finding | Recommendation |
| :--- | :--- | :--- |
| `package.json` | `"@google/genai": "latest"` is unpinned (currently resolved to `2.21.0`). `"lint": "next lint"` fails in Next.js `16.3.6` because `next lint` was removed from the CLI. | Pin `"@google/genai": "^2.21.0"` (**recommended**). Replace `next lint` only when ESLint is configured (**optional later**). |
| `tsconfig.json` | Clean (`strict: true`, `@/*` path alias, includes `.next/types/**/*.ts`). | **No change needed.** |
| `next.config.ts` | Minimal (`outputFileTracingRoot: __dirname`). | **No change needed.** |
| `tailwind.config.ts` | `./components/**/*` and `./app/**/*` match active code cleanly; `./pages/**/*` was already removed. | **No change needed.** *(Unused `colors.background`/`foreground` entries are harmless.)* |
| `postcss.config.mjs` | Standard `tailwindcss` + `autoprefixer`. | **No change needed.** |
| `.gitignore` | Ignores `.env`, `.env*`, `.env.local`, `/node_modules`, `/.next/`, `/out/`. | **No change needed.** *(Optional: ignore/untrack `tsconfig.tsbuildinfo` if desired.)* |

---

## 6. Security Observations (Verified)

- **No hardcoded secrets** found across `app/`, `components/`, `lib/`, configs, or `README.md`.
- **No `NEXT_PUBLIC_` secret prefixes** exist (`GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` are all server-only).
- **No `.env*`, secret, credential, or `.pem` files are tracked by Git** (`git ls-files` returned empty for matching patterns).
- **Legacy `script.js:10`** contains `const GEMINI_API_KEY = "";` (empty string; file is not served by Next.js).
- **Server/client guard gap:** `lib/ai/gemini.ts` lacks a `server-only` compile-time guard (see Section 3).
- **Pre-existing npm audit notice:** Prior `npm install` output reported `6 vulnerabilities (2 moderate, 3 high, 1 critical)`. Review separately with `npm audit` (avoid blind `npm audit fix --force`).

---

## 7. Proposed Changes for Next Implementation Step

### Recommended (Approved Scope Candidates)
1. **Uninstall 6 unused runtime dependencies** from `package.json` / `package-lock.json`:
   - `@react-pdf/renderer`
   - `@radix-ui/react-label`
   - `@radix-ui/react-slot`
   - `class-variance-authority`
   - `clsx`
   - `tailwind-merge`
2. **Pin `@google/genai`** in `package.json` from `"latest"` to `"^2.21.0"`.

### Optional Recommendations (Require Separate Approval)
3. **Install `server-only`** and add `import 'server-only';` to the top of `lib/ai/gemini.ts` and `lib/rate-limit.ts`.
4. **Create `.env.example`** documenting `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` with empty placeholder values.
5. **Untrack/ignore `tsconfig.tsbuildinfo`** so `npx tsc --noEmit` no longer marks the working tree dirty.
6. **Export `type Translations`** once from `lib/constants.ts` to remove the 6 duplicated aliases in `components/wizard/`.

### Verification Plan (When Implemented)
- Run `npx tsc --noEmit`, `npm run build`, `git diff --check`.
- Re-run the simulated API tests (rate limiting and Gemini failure-mode suite) against the built server.
