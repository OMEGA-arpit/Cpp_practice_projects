Act as a Senior Frontend & UI/UX Engineer specializing in Next.js 14+ (App Router), TypeScript, Tailwind CSS, and Supabase. 

Using the existing database schema (`supabase/schema.sql`), TypeScript types (`src/types/database.ts`), and nutrition helpers (`src/lib/nutrition.ts`) already in this workspace, build a **mobile-first, responsive Dashboard and Daily Food Diary UI** that feels like a native iOS/Android fitness app.

### 1. Design & UX Requirements
- **Visual Aesthetic:** Clean, modern, high-contrast mobile-app aesthetic with rounded cards (`rounded-2xl`), subtle shadows, and color-coded macro indicators (e.g., Blue for Protein, Amber/Green for Carbs, Rose/Purple for Fat).
- **Mobile-First Layout:** Center content on desktop (`max-w-lg mx-auto`) with a sticky bottom navigation bar (`Dashboard`, `Log Food`, `Progress`, `Profile`) so it looks and behaves like a native mobile app when installed as a PWA.
- **Instant Feedback:** Use optimistic UI updates or instant state refreshes when deleting a food log, updating water intake, or copying yesterday's meals.

### 2. Components & Pages to Generate
Please create and wire up the following files cleanly:

1. **`src/components/DateSelector.tsx`**:
   - A top header bar allowing users to switch between dates (`< Yesterday | Today, Dec 18 | Tomorrow >`) plus a quick "Today" reset button when viewing past/future dates.
2. **`src/components/CalorieRingCard.tsx`**:
   - A custom, smooth SVG **Circular Calorie Progress Ring** displaying **Remaining Calories** prominently in the center (calculated as `Goal - Food + Exercise`), with a subtle sub-label showing `Goal`, `Food`, and `Exercise` breakdown.
   - Turns red/warning state cleanly if daily calories exceed the goal.
   - Directly below the ring, include **3 horizontal Macro Progress Bars** for **Protein**, **Carbs**, and **Fat** showing `current / target g` and percentage fill.
3. **`src/components/MealSectionCard.tsx`**:
   - A reusable collapsible/expandable card component used for each of the 4 meal categories (`Breakfast`, `Lunch`, `Dinner`, `Snacks`).
   - Displays the meal's total calories in the header, lists each logged food item (`food_name`, `serving_qty + serving_unit`, `calories`, and mini macro pills `P / C / F`), includes a delete button per item, and has a prominent **`+ Add Food`** button at the bottom that navigates to or opens the food logger pre-selected for that `meal_type` and `log_date`.
4. **`src/components/WaterAndExerciseRow.tsx`**:
   - Two compact side-by-side interactive cards below the meals:
     - **Water Tracker Card:** Shows daily water logged (e.g., `1,500 / 2,500 ml`) with quick `+250ml` and `-250ml` buttons that immediately upsert into `water_logs`.
     - **Exercise Summary Card:** Shows total calories burned for the selected date and a quick modal/drawer trigger to log a new workout (`activity_name`, `duration_minutes`, `calories_burned`) into `exercise_logs`.
5. **`src/components/QuickAddModal.tsx`**:
   - A clean slide-up modal/drawer for **"Quick Add Calories/Macros"** (for when a user knows the calories/macros of a meal without searching the database) and a **"Copy Yesterday's Meals"** button that duplicates all `food_logs` from `selectedDate - 1 day` into `selectedDate`.
6. **`src/app/dashboard/page.tsx` & `src/components/BottomNav.tsx`**:
   - Assemble all components into the main `/dashboard` route, fetching the authenticated user's `profiles`, `food_logs`, `water_logs`, and `exercise_logs` for the active `selectedDate` from Supabase (include realistic mock/fallback state handling if the user hasn't completed onboarding yet).
   - Add the sticky `BottomNav` component across dashboard routes.

### 3. Code Quality Rules
- Ensure strict TypeScript compliance with zero `any` types.
- Handle loading skeletons cleanly while Supabase queries are resolving so the layout never jumps.
- Keep components modular and cleanly separated so we can plug the Open Food Facts search & barcode scanner modal directly into the `+ Add Food` action in the next step.
