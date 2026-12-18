# QA & Verification Report — Nourish (Calorie & Macro Tracker)

**Status:** Production-Ready for Vercel Deployment  
**Test Viewport:** Mobile (`390x844`) — Chromium via Playwright  
**Stack:** Next.js 14.2.25 (App Router), React 18.3.1, TypeScript 5.7.3 (strict), Tailwind CSS 3.4.17, Supabase SSR, Recharts, html5-qrcode

---

## 1. Automated Verification Summary

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| **TypeScript Strict Check** | `npx tsc --noEmit` | **PASS** | 0 errors across all `src/` and `tests/` files (zero `any` usage) |
| **Unit Tests (Vitest)** | `npm run test:unit` | **PASS** | 11 / 11 tests passed (`tests/unit/nutrition.test.ts`) |
| **Mobile E2E Tests (Playwright)** | `npm run test:e2e` | **PASS** | 4 / 4 full user journeys passed at `390x844` with 0 console errors |
| **Production Build & Lint** | `npm run build` | **PASS** | All 10 routes compiled, linted, type-checked, and prerendered cleanly |

---

## 2. Bugs Found & Fixed During Development & QA

1. **Implicit `any` in Supabase Server Cookie Adapter (`src/lib/supabase/server.ts`)**
   - **Issue:** `setAll(cookiesToSet)` lacked an explicit parameter type under strict TypeScript mode.
   - **Fix:** Added a strongly typed `CookieToSet` interface importing `CookieOptions` from `@supabase/ssr`.
2. **Disallowed Utility Class in `DateSelector.tsx`**
   - **Issue:** `DateSelector.tsx` contained `backdrop-blur-none`, which violated the `UI_guidelines.md` rule prohibiting `backdrop-blur-*` utilities anywhere in the codebase.
   - **Fix:** Removed `backdrop-blur-none` and retained clean solid `bg-[#F7F7F5]` header styling.
3. **E2E Authenticated Session Cookie Hydration (`tests/e2e/user-journeys.spec.ts`)**
   - **Issue:** `@supabase/ssr` browser client (`createBrowserClient`) reads session tokens from `sb-<project-ref>-auth-token` cookies before issuing `/auth/v1/user` calls; authenticated journeys without a seeded cookie fell back to default guest state.
   - **Fix:** Seeded the `sb-mock-supabase-auth-token` cookie in `setupMockBackend` when `authenticated: true`, enabling full verification of authenticated RLS-style REST flows.

---

## 3. Edge Cases Audited & Verified

### A. Timezone & Date Boundaries
- Audited entire codebase for `toISOString().split('T')[0]` — **0 occurrences**.
- All date operations use local timezone helpers in `src/lib/nutrition.ts` (`formatLocalDate`, `parseLocalDate`, `shiftLocalDate`, `formatDisplayDate`, `isValidLocalDateString`).
- Verified in unit tests across month boundaries (`2026-03-31` + 1 day -> `2026-04-01`), leap years (`2024-02-28` + 1 day -> `2024-02-29`), and year rollovers (`2026-12-31` + 1 day -> `2027-01-01`).

### B. Dirty External API Payloads (Open Food Facts)
- `normalizeOpenFoodFactsProduct()` sanitizes `null`, `undefined`, `NaN`, `Infinity`, negative numbers, and non-numeric strings to `0`.
- Handles `0g` or missing `serving_quantity` by safely falling back to `100g` per-100g nutriments (preventing divide-by-zero or `NaN` calorie displays).
- `searchOpenFoodFacts()` and `fetchFoodByBarcode()` wrap `fetch` in an `AbortController` timeout (`10s` / `8s`) and return clean empty/null fallbacks without crashing the UI.

### C. Safe Calorie Floors & Nutrition Math
- Mifflin-St Jeor BMR & TDEE formulas verified against reference calculations for male, female, and non-binary/other profiles.
- Safe minimum calorie floors are strictly enforced in `calculateNutritionTargets()` and on the Profile goal editor:
  - Female: `1,200 kcal` minimum
  - Male: `1,500 kcal` minimum
  - Other: `1,350 kcal` minimum
- Macro splits (`protein`, `carbs`, `fat`) dynamically scale to the floor-clamped calorie target.

### D. Double-Submit Prevention & Hardware Lifecycle
- In-flight `isSubmitting` / `isUpdatingWater` / `isSaving` guards disable submit buttons across `FoodDetailModal`, `CreateCustomFoodModal`, `QuickAddModal`, `WaterAndExerciseRow`, `onboarding/page.tsx`, `progress/page.tsx`, and `profile/page.tsx`.
- `BarcodeScannerModal` dynamically imports `html5-qrcode`, stops active camera tracks and clears the scanner on unmount or modal close, and gracefully falls back to manual barcode entry if camera permissions are denied or unavailable.

### E. UI Design System Compliance (`UI_guidelines.md`)
- Warm alabaster canvas (`#F7F7F5`) and crisp white cards (`#FFFFFF`) with `border-neutral-200/80` and subtle `shadow-card`.
- Zero purple/indigo/violet classes, zero glassmorphism/backdrop-blur, zero heavy shadows.
- `tabular-nums` applied to all calorie counters, macro readouts, water volumes, and weight metrics.
- Recharts charts wrapped in `<ResponsiveContainer width="100%" height={260}>` with clean empty states.

---

## 4. Test Suite Coverage Details

### Unit Tests (`tests/unit/nutrition.test.ts` — 11 passed)
- Mifflin-St Jeor BMR calculation for male, female, and other genders.
- TDEE calculation across activity multipliers.
- Safe calorie floor clamping (`1,200` female / `1,500` male) when an aggressive deficit would drop below safe minimums.
- Open Food Facts dirty payload normalization (`null`, `NaN`, negative values, `0g` serving fallback, missing product name).
- Serving multiplier scaling (`0.5x`, `1.5x`, `2x`, negative/zero clamping).
- Local timezone date formatting, shifting, leap year handling, and validation.

### Mobile E2E User Journeys (`tests/e2e/user-journeys.spec.ts` — 4 passed)
1. **Journey 1 (Auth + Onboarding -> Dashboard):** Sign up on `/login`, complete 3-step BMR/TDEE wizard on `/onboarding`, verify calculated `2,259 kcal` target, save to `profiles`, land on `/dashboard` showing `2,259` remaining calories.
2. **Journey 2 (Search + Barcode -> Diary Math):** Search Open Food Facts (`Greek Yogurt`), log `1.5x` serving to Lunch (`150 kcal`, `27g` protein), open Barcode Scanner manual fallback (`3017620422003`), log to Dinner (`200 kcal`), verify total food (`350`), remaining (`1,800`), and protein bar (`29g`).
3. **Journey 3 (Water + Exercise + Copy Yesterday + Delete):** Increment water `+250ml`, log `300 kcal` workout (`Remaining` increases to `2,450`), open Quick Add drawer and Copy Yesterday's Meals (`300 kcal` oats), delete the copied food item and confirm `Remaining` recalculates back to `2,450`.
4. **Journey 4 (Progress WeightChart + Profile Goal Update):** Log `77.8 kg` on `/progress`, verify Current Weight readout and Recharts SVG chart render, update daily calorie goal to `1,950` on `/profile`, verify `/dashboard` reflects `1,950` goal and remaining calories with **0 console errors**.

---

## 5. Production Deployment Readiness (Vercel)

To deploy to Vercel:
1. Run `supabase/schema.sql` in the Supabase SQL Editor to create all tables, indexes, triggers, and RLS policies.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Environment Variables (see `.env.example`).
3. Deploy the repository root (`/home/arpit_jain2001/Learning/Practise_Projects/FOOD_app`) — `next build` succeeds with zero warnings or errors.
