# Build Checklist — Nourish (Calorie & Macro Tracker)

Tracking every deliverable, database table, UI component, edge-case fix, and test suite across all 5 requirement specifications and `UI_guidelines.md`.

---

## Milestone 1: Project Architecture, Database Schema & Foundation (`initial_setup.md`)
- [x] Next.js 14+ (App Router), TypeScript, Tailwind CSS project configuration (`package.json`, `tsconfig.json`, `next.config.mjs`, `tailwind.config.ts`, `postcss.config.mjs`, `src/app/layout.tsx`, `src/app/globals.css`)
- [x] Install core dependencies (`next`, `react`, `react-dom`, `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, `recharts`, `html5-qrcode`)
- [x] `PROJECT_STRUCTURE.md` — Complete visual folder tree
- [x] `supabase/schema.sql` — Tables (`profiles`, `custom_foods`, `saved_meals`, `food_logs`, `water_logs`, `exercise_logs`, `weight_logs`), indexes, RLS policies on every table, `handle_new_user()` profile auto-creation trigger
- [x] `src/types/database.ts` — Strict TypeScript interfaces for all tables, enums, and normalized Open Food Facts API responses
- [x] `src/lib/nutrition.ts` — Pure Mifflin-St Jeor BMR, TDEE, safe calorie floor enforcement (`1,200` female / `1,500` male), macro split calculator, Open Food Facts search & barcode fetchers with dirty-payload normalization, local date (`YYYY-MM-DD`) helpers
- [x] `src/lib/supabase/client.ts` & `src/lib/supabase/server.ts` — Supabase browser & server clients
- [x] `public/manifest.json`, PWA icons, & `.env.example`
- [x] Quality Gate 1: `npx tsc --noEmit` passes with 0 errors

---

## Milestone 2: Dashboard & Daily Food Diary UI (`prompt2.md` + `UI_guidelines.md`)
- [x] `src/components/DateSelector.tsx` — Date switcher (`< Yesterday | Today | Tomorrow >`) + quick "Today" reset button
- [x] `src/components/CalorieRingCard.tsx` — Custom SVG Circular Calorie Ring (`Goal - Food + Exercise`), over-budget coral/rose state, 3 horizontal Macro Progress Bars (Protein, Carbs, Fat) with `tabular-nums`
- [x] `src/components/MealSectionCard.tsx` — Collapsible/expandable card for Breakfast, Lunch, Dinner, Snacks with item list, macro pills, delete action, and `+ Add Food` CTA
- [x] `src/components/WaterAndExerciseRow.tsx` — Side-by-side Water Tracker (`+250ml` / `-250ml` with double-submit guard) and Exercise Summary + Log Workout drawer
- [x] `src/components/QuickAddModal.tsx` — Slide-up drawer for Quick Add Calories/Macros + Copy Yesterday's Meals
- [x] `src/components/BottomNav.tsx` — Clean sticky mobile navigation (`Dashboard`, `Log Food`, `Progress`, `Profile`)
- [x] `src/app/dashboard/page.tsx` — Full dashboard assembly with Supabase fetching, loading skeletons, optimistic updates, and fallback handling
- [x] Quality Gate 2: `npx tsc --noEmit` passes with 0 errors

---

## Milestone 3: Food Search, Custom Foods & Barcode Scanner (`prompt3.md`)
- [x] `src/components/BarcodeScannerModal.tsx` — `html5-qrcode` rear-camera viewfinder, scanning guide, proper cleanup on unmount, camera permission fallback + manual barcode input
- [x] `src/components/FoodDetailModal.tsx` — Serving size multiplier drawer (`0.5x`, `1x`, `1.5x`, `2x`, custom qty) with live recalculated Calories/Protein/Carbs/Fat/Fiber, double-submit guard, inserts into `food_logs`
- [x] `src/components/CreateCustomFoodModal.tsx` — Form modal for `custom_foods` with "Save and log immediately to today's diary" toggle
- [x] `src/app/log-food/page.tsx` — Meal selector, 3 tabs (`Search`, `My Foods`, `Recent`), 400ms debounced Open Food Facts search, barcode scan trigger, loading skeletons & empty states
- [x] Dashboard & BottomNav integration preserving `meal` and `date` query params
- [x] Quality Gate 3: `npx tsc --noEmit` passes with 0 errors

---

## Milestone 4: Auth, Onboarding Calculator, Progress Charts & Profile (`prompt4.md`)
- [x] `src/app/login/page.tsx` — Email/Password Sign In & Sign Up toggle + optional Google OAuth using Supabase Auth
- [x] `src/app/page.tsx` — Root session router redirecting cleanly to `/login`, `/onboarding`, or `/dashboard` without redirect loops
- [x] `src/app/onboarding/page.tsx` — 3-step BMR/TDEE wizard (Body Metrics -> Lifestyle & Goal -> Personalized Plan with live sliders, safe calorie floor warnings, saving to `profiles` + initial `weight_logs`)
- [x] `src/components/WeightChart.tsx` — Recharts `LineChart` (`7D`, `30D`, `90D`, `All`) with Target Weight dashed reference line & empty state
- [x] `src/components/MacroHistoryChart.tsx` — Recharts 7-day Calorie & Macro Consistency `BarChart` with calorie goal reference line
- [x] `src/app/progress/page.tsx` — Weight logger card, Starting/Current/Total Change stats, WeightChart, and 7-day Macro Consistency chart
- [x] `src/app/profile/page.tsx` — Account info, BMR/TDEE stats, editable Nutrition & Macro Goals with safe floor enforcement, Recalculate Targets, PWA Install Guide, Sign Out
- [x] Quality Gate 4: `npx tsc --noEmit` passes with 0 errors

---

## Milestone 5: Edge-Case Hardening, Automated Testing & QA (`prompt5.md`)
- [x] Edge-case audit: Local timezone `YYYY-MM-DD` date handling across all pages & helpers
- [x] Edge-case audit: Dirty Open Food Facts payloads (`null`/`NaN`/negative/0g serving/network timeout)
- [x] Edge-case audit: Aggressive/invalid inputs & safe calorie floor clamping
- [x] Edge-case audit: Double-submit prevention & auth session expiry / redirect loop guards
- [x] Install & configure **Vitest** (`vitest.config.ts`) and **Playwright** (`playwright.config.ts`)
- [x] `tests/unit/nutrition.test.ts` — Unit tests for BMR/TDEE/floors, OFF normalizer, serving multipliers, local date boundaries
- [x] `tests/e2e/user-journeys.spec.ts` — Mobile (`390x844`) E2E tests for Journeys 1, 2, 3, and 4 with mocked Supabase & Open Food Facts
- [x] Run `npx tsc --noEmit`, `npm run test:unit`, `npm run test:e2e`, and `npm run build` — all passing
- [x] Generate `QA_REPORT.md`
