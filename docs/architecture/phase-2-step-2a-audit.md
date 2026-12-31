# Phase 2, Step 2A — Component Architecture Audit

**Project:** Delhi NCR Complaint Portal  
**Date:** 2026-12-31  
**Scope:** Audit only — no application source code was modified during this audit.  
**Git working-tree status at audit time (`git status --short`):** clean (no uncommitted modifications or untracked files).

---

## 1. Current Component & State Architecture (`app/page.tsx`, 665 lines)

The entire active application lives inside a single `"use client"` component (`Home`) in `app/page.tsx`.

### State Variables (11 total)

| State | Type & Default | Line | Purpose |
| :--- | :--- | :--- | :--- |
| `lang` | `"en" \| "hi"` (`"en"`) | 27 | Active UI language & language sent to `/api/generate-letter` |
| `step` | `number` (`1`) | 28 | Current wizard step (`1`–`4`) |
| `selectedDept` | `Department \| null` (`null`) | 29 | Selected Delhi civic department |
| `userName` | `string` (`""`) | 32 | Complainant full name (Step 2) |
| `userPhone` | `string` (`""`) | 33 | Optional mobile/contact (Step 2) |
| `userAddress` | `string` (`""`) | 34 | Locality/address/ward (Step 2) |
| `userProblem` | `string` (`""`) | 35 | Complaint description (Step 2) |
| `urgency` | `string` (`"Normal"`) | 36 | Priority level: `Normal` / `Urgent` / `Emergency` |
| `loading` | `boolean` (`false`) | 39 | Spinner state while waiting for `/api/generate-letter` |
| `letterText` | `string` (`""`) | 40 | Generated/edited formal letter (Steps 3, 4 & print view) |
| `copied` | `boolean` (`false`) | 41 | Temporary 2.5 s feedback for Copy button (Step 4 only) |

### Derived Values, Helpers & Event Handlers

| Symbol | Lines | Responsibility |
| :--- | :--- | :--- |
| `t` | 43 | `UI_TRANSLATIONS[lang]` lookup |
| `getIcon(iconName)` | 46–61 | Maps department `icon` strings to Lucide icon components |
| `handleGenerateLetter()` | 63–165 | Validates required fields via `alert()`, moves to Step 3, calls `POST /api/generate-letter`, silently swallows errors into an inline bilingual fallback template |
| `handleCopyText()` | 167–171 | Copies `letterText` via `navigator.clipboard.writeText()` and sets `copied` for 2.5 s |
| `handleOpenWhatsapp()` | 173–176 | Opens `https://wa.me/?text=...` with encoded letter |
| `handleOpenEmail()` | 178–183 | Opens `mailto:${selectedDept.email}?subject=...&body=...` |
| `handleDownloadPDF()` | 185–214 | Guards blank text, waits for `document.fonts.ready`, sets temp `document.title`, restores on `afterprint`, calls `window.print()` |
| `printableParagraphs` | 216–220 | Splits `letterText` on blank lines (`/\n\s*\n/`) for print rendering |
| `handleReset()` | 222–230 | Resets `step`, `selectedDept`, `userName`, `userPhone`, `userAddress`, `userProblem`, `letterText` *(note: currently does not reset `urgency`)* |

### Rendering & Logic Observations

- **Header + language toggle** (`app/page.tsx:234–255`): sticky bar with logo, `t.title`/`t.subtitle`, and `en`/`hi` toggle button (`no-print`).
- **Progress indicator** (`app/page.tsx:259–299`): 4 numbered/check nodes + percentage bar (`((step - 1) / 3) * 100%`).
- **Step 1 — Department selection** (`app/page.tsx:302–355`): 2-column grid of `DEPARTMENTS`; Continue button disabled until `selectedDept` is set.
- **Step 2 — User & problem details** (`app/page.tsx:358–453`): controlled inputs (`userName`, `userPhone`, `userAddress`, `urgency`, `userProblem`), Back and Generate buttons. Validation happens on click inside `handleGenerateLetter()`, not via a disabled button state.
- **Step 3 — AI generation & review** (`app/page.tsx:456–514`): shows spinner when `loading`, otherwise editable `<textarea>` bound to `letterText`, Back, Regenerate, and Proceed buttons. **No separate error banner or `isFallback` state exists today** — both API fallback (`data.isFallback`) and HTTP/network errors silently display letter text.
- **Step 4 — Dispatch & export** (`app/page.tsx:517–622`): department summary card, disclaimer banner, WhatsApp/Email/Copy/PDF action cards, Back and File Another Complaint buttons.
- **Footer** (`app/page.tsx:626–638`): global disclaimer (`no-print`).
- **Printable document** (`app/page.tsx:641–662`): hidden `<article id="printable-letter" className="printable-letter" lang={lang} aria-hidden="true">` rendering `printableParagraphs`.

---

## 2. Proposed Component Tree

Keeping the structure clean and pragmatic — **no Context API, no external state library, no custom hook** (10 simple `useState` hooks in one parent is straightforward and easy to trace), and **no over-fragmented micro-components** (the language toggle stays inside `WizardHeader` and the short global footer stays in `app/page.tsx`):

```text
app/page.tsx  (Client Component — owns wizard state, API call, reset)
├── WizardHeader            (components/wizard/wizard-header.tsx)
├── <main className="no-print ...">
│   ├── ProgressIndicator   (components/wizard/progress-indicator.tsx)
│   ├── DepartmentStep      (components/wizard/department-step.tsx)        [step === 1]
│   ├── DetailsStep         (components/wizard/details-step.tsx)           [step === 2]
│   ├── GeneratedLetterStep (components/wizard/generated-letter-step.tsx)  [step === 3]
│   └── ShareExportStep     (components/wizard/share-export-step.tsx)      [step === 4]
├── <footer className="no-print ...">  (kept inline — 13 lines)
└── PrintableLetter         (components/printable-letter.tsx)
```

### Server vs. Client Components

- `app/layout.tsx` remains a **Server Component**.
- `app/page.tsx` remains a **Client Component** (`"use client"`).
- All child components imported directly by `app/page.tsx` run inside the client boundary. None require `"use client"` themselves (except optionally `components/wizard/share-export-step.tsx` for explicit self-documentation).

---

## 3. Exact Files to Create or Modify

| Action | Path | Responsibility | Existing Code Moved In |
| :--- | :--- | :--- | :--- |
| **Create** | `components/wizard/wizard-header.tsx` | Sticky header bar, portal title/subtitle, EN/HI toggle button | `app/page.tsx:234–255` |
| **Create** | `components/wizard/progress-indicator.tsx` | 4-step node tracker & progress bar | `app/page.tsx:259–299` |
| **Create** | `components/wizard/department-step.tsx` | Step 1 department grid, `getIcon()`, Continue action | `app/page.tsx:46–61, 302–355` |
| **Create** | `components/wizard/details-step.tsx` | Step 2 controlled form fields, Back & Generate actions | `app/page.tsx:358–453` |
| **Create** | `components/wizard/generated-letter-step.tsx` | Step 3 loading spinner, editable letter textarea, Back/Regenerate/Proceed | `app/page.tsx:456–514` |
| **Create** | `components/wizard/share-export-step.tsx` | Step 4 department summary, disclaimer, WhatsApp/Email/Copy/PDF handlers & local `copied` state, Back & Reset | `app/page.tsx:41, 167–214, 517–622` |
| **Create** | `components/printable-letter.tsx` | Hidden print-only `<article id="printable-letter">` + paragraph splitting | `app/page.tsx:216–220, 641–662` |
| **Modify** | `app/page.tsx` | Thin orchestrator (~180 lines instead of 665): holds shared wizard state, `handleGenerateLetter`, `handleReset`, footer, and composes the 7 components | Retains lines `26–40, 43, 63–165, 222–230, 626–638` |

### Files That Must Remain Unchanged

- `app/api/generate-letter/route.ts`
- `app/layout.tsx`
- `app/globals.css`
- `lib/constants.ts`
- `tailwind.config.ts` (already includes `"./components/**/*.{js,ts,jsx,tsx,mdx}"`)
- `package.json`
- `index.html`
- `script.js`
- `style.css`

---

## 4. State & Props Communication Plan

### State Remaining in `app/page.tsx` (Shared Across Steps)

- `lang`, `step`, `selectedDept`, `userName`, `userPhone`, `userAddress`, `userProblem`, `urgency`, `loading`, `letterText`.
- Handlers: `handleGenerateLetter`, `handleReset`, `setLang`, `setStep`, `setSelectedDept`, field setters, `setLetterText`.
- **Rationale:** `userName`, `userAddress`, `userProblem`, `urgency`, `selectedDept`, and `lang` are needed by `handleGenerateLetter()` (Steps 2 & 3) and `ShareExportStep` (Step 4). `letterText` is needed by Steps 3, 4, **and** `PrintableLetter`.

### State Moving Into `ShareExportStep` (Local Only)

- `copied` state (`useState(false)`), plus `handleCopyText`, `handleOpenWhatsapp`, `handleOpenEmail`, and `handleDownloadPDF`.
- **Rationale:** Nothing outside Step 4 needs `copied` or those click handlers.

### No Context API / No Custom Hook Yet

Every component receives only clear, typed props — simple enough to understand at a glance. Revisit a custom hook (`useComplaintWizard`) only if future steps add inline validation, `AbortController`, or `localStorage` drafts.

### Exact Props Summary

| Component | Props |
| :--- | :--- |
| `WizardHeader` | `lang`, `t`, `onToggleLang` |
| `ProgressIndicator` | `step`, `t` |
| `DepartmentStep` | `departments`, `selectedDept`, `lang`, `t`, `onSelectDept`, `onContinue` |
| `DetailsStep` | `userName`, `userPhone`, `userAddress`, `userProblem`, `urgency`, `t`, `onNameChange`, `onPhoneChange`, `onAddressChange`, `onProblemChange`, `onUrgencyChange`, `onBack`, `onGenerate` |
| `GeneratedLetterStep` | `loading`, `letterText`, `lang`, `t`, `onLetterChange`, `onBack`, `onRegenerate`, `onProceed` |
| `ShareExportStep` | `selectedDept`, `userName`, `letterText`, `lang`, `t`, `onBack`, `onReset` |
| `PrintableLetter` | `letterText`, `lang` |

---

## 5. Potential Regression Risks

1. **Print CSS selector break:** Moving the printable block into `PrintableLetter` must preserve the exact `id="printable-letter"`, `className="printable-letter"`, `lang={lang}`, `printable-letter-body`, `printable-letter-paragraph`, and `printable-letter-footer` class names — and `no-print` must remain on `<header>`, `<main>`, and `<footer>`.
2. **Accidental DOM/layout change:** Wrapping Step 1–4 contents in extra `<div>` elements could alter spacing (`space-y-6`, flex layouts). Move the exact JSX root elements unchanged.
3. **Timer leak on `copied` (minor):** Moving `copied` into `ShareExportStep` clears `copied` automatically when navigating back to Step 3 (unmount). Timeout cleanup via ref can be added separately later if desired; keep behavior identical for now.
4. **Silent `useState` reset behavior:** `handleReset()` currently does *not* reset `urgency`. Do not change that inside this pure refactor unless explicitly approved as a bug fix.
5. **Client `alert()` / hardcoded Step 4 English text / `isFallback` banner:** Preserve exact existing behavior during the refactor so UI diffs stay verifiable; fix UX/i18n/error banners in a separate follow-up step.
6. **File casing & Tailwind:** Keep lowercase kebab-case filenames (`wizard-header.tsx`, etc.) matching project convention; all classes remain intact for Tailwind's `./components/**` glob.

---

## 6. Recommended Implementation Order

1. Create `components/printable-letter.tsx` (zero dependencies; isolates print layout first).
2. Create `components/wizard/wizard-header.tsx` and `components/wizard/progress-indicator.tsx`.
3. Create `components/wizard/department-step.tsx` (moves `getIcon()` with it).
4. Create `components/wizard/details-step.tsx`.
5. Create `components/wizard/generated-letter-step.tsx`.
6. Create `components/wizard/share-export-step.tsx` (moves `copied` + export/print handlers).
7. Wire all 7 components into `app/page.tsx` and remove the duplicated inline JSX/helpers.
8. Verify with `npx tsc --noEmit`, `npm run build`, `git diff --check`, and a manual walkthrough of Steps 1–4, EN/HI toggle, and print preview.
