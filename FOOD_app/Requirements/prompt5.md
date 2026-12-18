Act as a Principal QA Automation & Reliability Engineer. Perform a comprehensive **high-level code audit, edge-case hardening, and automated test suite implementation** across this entire Next.js + Supabase Calorie Tracker application to ensure it handles real-world user behavior without crashing or corrupting data.

### Phase 1: Real-World Edge-Case Audit & Bug Fixes
Before writing tests, inspect our existing files (`src/lib/nutrition.ts`, `src/app/...`, `src/components/...`, and `supabase/schema.sql`) and fix any gaps in these real-world user scenarios:

1. **Timezone & Midnight Rollover Bugs:**
   - Ensure `log_date` formatting uses the user's **local calendar date** (`YYYY-MM-DD`) rather than `new Date().toISOString().split('T')[0]` (which shifts to tomorrow/yesterday in UTC timezones like IST/PST late at night).
2. **Dirty Third-Party API Data (Open Food Facts):**
   - Ensure searches and barcode lookups gracefully handle products with missing names, `null`/`NaN` macros, `0g` serving sizes, negative numbers, or network timeouts without crashing the UI.
3. **Aggressive / Invalid User Inputs:**
   - Guard against `0` or negative serving quantities, extreme body weights/heights in Onboarding, and enforce safe calorie floors (`1,200 kcal` female / `1,500 kcal` male) on both client inputs and calculation helpers.
4. **Network Offline / Slow Connection & Auth Race Conditions:**
   - Ensure rapid double-clicks on "Add Food" or `+250ml Water` cannot create duplicate database entries (disable submit buttons while mutating).
   - Ensure expired Supabase sessions redirect cleanly to `/login` without infinite redirect loops between `/`, `/onboarding`, and `/dashboard`.

### Phase 2: Automated Test Suite Generation
Install and configure **Vitest** (for fast unit/integration tests) and **Playwright** (for real-world browser & mobile viewport E2E user testing), then create the following test files and run them via terminal commands to verify everything passes:

1. **`tests/unit/nutrition.test.ts` (Vitest):**
   - Test Mifflin-St Jeor BMR, TDEE, and macro calculations across male/female, weight loss/gain/maintenance, and safe minimum calorie floor clamping.
   - Test Open Food Facts response normalizer with malformed payloads, missing fields, and decimal serving multipliers (`0.33x`, `1.5x`, `2.75x`).
   - Test local date utility functions around midnight boundaries.
2. **`tests/e2e/user-journeys.spec.ts` (Playwright — Mobile Viewport `390x844` iPhone 14 size):**
   - Mock Supabase Auth/REST endpoints and Open Food Facts responses so tests run fast and deterministically without polluting production data.
   - **Journey 1 (New User Onboarding):** Sign up -> complete 3-step BMR/TDEE wizard -> verify redirection to `/dashboard` with matching calorie ring target.
   - **Journey 2 (Food Search, Barcode & Diary Math):** Search a food -> adjust serving to `1.5x` -> log to Lunch -> open Barcode Scanner -> enter manual barcode fallback -> log to Dinner -> verify Dashboard Calorie Ring (`Goal - Food + Exercise`) and Macro Bars update accurately.
   - **Journey 3 (Quick Actions & Edge Cases):** Test `+250ml` water increment, logging an exercise and verifying net remaining calories increase, "Copy Yesterday's Meals", and deleting a food item.
   - **Journey 4 (Progress & Profile):** Log a new weight entry -> verify `WeightChart` renders without console errors -> update calorie goal in Profile -> verify Dashboard reflects the new target.

### Phase 3: Execution & Final Report
- Run the TypeScript type-checker (`npx tsc --noEmit`), Vitest suite, and Playwright E2E suite in the terminal.
- Fix any failing tests, TypeScript errors, or console warnings automatically.
- Output a concise **`QA_REPORT.md`** summarizing every bug found, every edge case verified, and confirming readiness for production deployment on Vercel.
