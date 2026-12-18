Act as a Senior Full-Stack Engineer specializing in Next.js 14+ (App Router), TypeScript, Tailwind CSS, Supabase, and mobile browser hardware APIs.

Using the existing database schema (`supabase/schema.sql`), TypeScript types (`src/types/database.ts`), nutrition helpers (`src/lib/nutrition.ts`), and Dashboard components already in this workspace, build the complete **Food Search, Custom Foods, & Camera Barcode Scanner** experience.

### 1. User Flow & UX Requirements
- **Entry Point:** Accessible both via `/log-food` (from `BottomNav`) and directly from clicking **`+ Add Food`** inside any `MealSectionCard` on `/dashboard` (passing `meal_type` and `log_date` via URL query params like `/log-food?meal=lunch&date=2026-12-18`).
- **Tabbed Interface:** At the top of the screen, include a meal selector dropdown (`Breakfast`, `Lunch`, `Dinner`, `Snacks`) and 3 clean tabs:
  1. **`Search`** (Open Food Facts global database + barcode scan trigger)
  2. **`My Foods`** (User's saved `custom_foods` + "Create New Food" button)
  3. **`Recent`** (Last 20 unique foods the user logged in `food_logs` for 1-tap re-logging)
- **Serving Size Adjuster Drawer:** Tapping *any* food item (from search, barcode scan, custom foods, or recent) opens a clean bottom-sheet modal (`FoodDetailModal`) where the user can adjust the **number of servings** (e.g., `0.5`, `1`, `1.5`, `2`, or custom grams/servings) and see **live recalculated Calories, Protein, Carbs, Fat, and Fiber** before tapping **"Add to [Meal]"**.

### 2. Components & Pages to Generate
Please create and wire up the following files cleanly:

1. **`src/components/BarcodeScannerModal.tsx`**:
   - Uses `html5-qrcode` to open the device's rear camera (`facingMode: "environment"`) inside a clean viewfinder overlay with a scanning guide box and close button.
   - Handles camera permission errors gracefully with a fallback manual barcode input field (so desktop users can also type a barcode like `3017620422003` to test).
   - When a barcode is detected, stops the camera cleanly, fetches product nutrition from Open Food Facts via `src/lib/nutrition.ts`, and passes the result straight into `FoodDetailModal` (or prompts the user to create a Custom Food if the barcode isn't found in Open Food Facts).
2. **`src/components/FoodDetailModal.tsx`**:
   - Slide-up bottom drawer showing the selected food's name, brand, serving unit, and macro breakdown.
   - Allows editing `serving_qty` with quick multiplier pills (`0.5x`, `1x`, `1.5x`, `2x`) or a numeric input, dynamically scaling all nutrition values in real time.
   - On submit, inserts the record into Supabase `food_logs` for the active `log_date` and `meal_type`, shows a brief success toast, and redirects back to `/dashboard?date=...`.
3. **`src/components/CreateCustomFoodModal.tsx`**:
   - Clean form modal allowing users to save a new item into Supabase `custom_foods` (`food_name`, `brand`, `serving_size`, `serving_unit`, `calories`, `protein`, `carbs`, `fat`, `fiber`).
   - Includes a toggle: **"Save and log immediately to today's diary"**.
4. **`src/app/log-food/page.tsx`**:
   - Debounced search bar (`400ms` delay) with a prominent **Barcode Scan icon button** on the right side of the input.
   - Renders clean, tappable food cards showing food name, brand, serving size, calories badge, and `P / C / F` macro summary.
   - Implements the `Search`, `My Foods`, and `Recent` tabs with proper loading skeletons and empty states.
5. **Wire Up Dashboard Integration:**
   - Ensure the `+ Add Food` buttons in `src/components/MealSectionCard.tsx` and the `Log Food` tab in `src/components/BottomNav.tsx` navigate smoothly to `/log-food` preserving the selected `date` and `meal_type`.

### 3. Code Quality & Edge-Case Rules
- Prevent camera memory leaks: ensure `Html5Qrcode` scanner instances are properly stopped and cleared inside `useEffect` cleanup when `BarcodeScannerModal` closes or unmounts.
- Handle missing/incomplete nutrition fields from Open Food Facts safely (defaulting `null`/`undefined` macros to `0` rather than `NaN`).
- Maintain strict TypeScript safety with zero `any` types.
