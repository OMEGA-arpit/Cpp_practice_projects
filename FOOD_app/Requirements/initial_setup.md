Act as a Principal Full-Stack Software Architect. I want to build a modern, production-ready, mobile-first Calorie & Macro Tracker web application (similar to MyFitnessPal or Lose It!) using a 100% free-tier tech stack: **Next.js 14+ (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth)**, **Recharts**, and the **Open Food Facts API**.

Your goal right now is to **scaffold the complete project directory structure, configuration files, TypeScript types, and the PostgreSQL database schema** before we write the UI components.

### 1. Core Application Requirements to Support in Architecture
- **Auth & Onboarding:** User signup/login via Supabase Auth, plus an onboarding flow that calculates BMR (Mifflin-St Jeor equation) and TDEE based on age, gender, height, current weight, target weight, activity level, and goal (lose, maintain, gain).
- **Daily Food Diary:** Log foods under 4 categories (`breakfast`, `lunch`, `dinner`, `snacks`) for any selected date. Track Calories, Protein (g), Carbs (g), Fat (g), and Fiber (g). Support "Copy Yesterday's Meals" and "Quick Add Calories".
- **Food Search, Custom Foods & Barcode Scanning:**
  - Server-side/client utility to query the free **Open Food Facts API** (by search query and by barcode UPC/EAN).
  - Ability for users to create/save `custom_foods` and reusable multi-ingredient `saved_meals` (recipes).
- **Progress, Water & Exercise Tracking:**
  - Daily water intake tracker (in ml/glasses).
  - Manual exercise logger (activity name, duration in minutes, calories burned) that adjusts net daily calories.
  - Weight history log with trend data for charts.
- **PWA (Progressive Web App) Ready:** Include `public/manifest.json` and metadata setup so users can install the web app onto iOS/Android home screens like a native app.

### 2. Deliverables Required in This Step
Please generate the following files cleanly and completely:

1. **`PROJECT_STRUCTURE.md`**: A complete visual folder tree (`src/app/...`, `src/components/...`, `src/lib/...`, `src/types/...`, `supabase/...`) organizing pages, reusable UI components, API wrappers, and custom hooks cleanly.
2. **`supabase/schema.sql`**: A complete, runnable PostgreSQL migration script for Supabase that creates:
   - `profiles` (linked to `auth.users`, storing physical stats, activity level, daily calorie goal, and macro targets in grams).
   - `custom_foods` (user-created food items with serving size, unit, and macros).
   - `food_logs` (daily diary entries with `log_date`, `meal_type`, `food_name`, `brand`, `barcode`, `serving_qty`, `serving_unit`, `calories`, `protein`, `carbs`, `fat`, `fiber`).
   - `water_logs` (daily water intake entries).
   - `exercise_logs` (daily workouts and calories burned).
   - `weight_logs` (historical weight entries with `logged_at` date).
   - **Row Level Security (RLS) policies** on every table ensuring users can only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` their own data, plus a Postgres trigger to automatically create a row in `profiles` when a new user signs up.
3. **`src/types/database.ts`**: Strict TypeScript interfaces matching every table and enum in `schema.sql`, plus normalized types for Open Food Facts API responses.
4. **`src/lib/nutrition.ts`**: Pure TypeScript helper functions for:
   - Calculating BMR, TDEE, and recommended macro splits.
   - Searching Open Food Facts (`https://openfoodfacts.org`) and fetching by barcode (`https://openfoodfacts.org{barcode}.json`) with clean fallback handling when nutrition fields are missing.
5. **`public/manifest.json` & `.env.example`**: Ready-to-use PWA manifest and environment variable template (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

Do not generate the frontend React UI pages yet. Focus strictly on establishing a rock-solid, type-safe foundation, database schema, and API layer first.
