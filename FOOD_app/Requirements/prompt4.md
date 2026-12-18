Act as a Senior Full-Stack Engineer specializing in Next.js 14+ (App Router), TypeScript, Tailwind CSS, Supabase Auth, and Recharts.

Using the existing database schema (`supabase/schema.sql`), TypeScript types (`src/types/database.ts`), nutrition helpers (`src/lib/nutrition.ts`), and components already in this workspace, build the **Authentication pages, Multi-Step Onboarding BMR/TDEE Calculator, Weight & Analytics Progress Page, and Profile Settings Page**.

### 1. User Flow & Safety Rules
- **Auth Guarding:** Create a clean Login/Signup page (`/login`) using Supabase Auth (Email + Password, with optional Google OAuth button). Redirect unauthenticated users to `/login`, and redirect authenticated users with incomplete profile stats to `/onboarding`.
- **Safe Metabolic Limits:** In the BMR/TDEE calculator and Profile goal editor, enforce safe minimum daily calorie floors (`1,200 kcal/day` minimum for females and `1,500 kcal/day` minimum for males) with a clear, friendly UI warning if a user tries to manually set an overly aggressive deficit.
- **Responsive Charts:** Ensure all Recharts visualizations use `<ResponsiveContainer width="100%" height={260}>` so charts render crisply on both mobile screens and desktop without overflow.

### 2. Components & Pages to Generate
Please create and wire up the following files cleanly:

1. **`src/app/login/page.tsx` & `src/app/page.tsx`**:
   - Clean mobile-first Login / Sign Up toggle card using Supabase Auth (`signInWithPassword` and `signUp`).
   - Update root `src/app/page.tsx` to check the user's Supabase session and redirect cleanly to `/dashboard` (or `/onboarding` if stats are missing, or `/login` if signed out).
2. **`src/app/onboarding/page.tsx`**:
   - A smooth 3-step interactive onboarding wizard:
     - **Step 1 (Body Metrics):** Gender, Age, Height (`cm`), Current Weight (`kg`), Target Weight (`kg`).
     - **Step 2 (Lifestyle & Goal):** Activity Level selector cards (`Sedentary`, `Lightly Active`, `Moderately Active`, `Very Active`) and Goal selector (`Lose Weight`, `Maintain Weight`, `Gain Muscle`).
     - **Step 3 (Your Personalized Plan):** Live calculation using `src/lib/nutrition.ts` (Mifflin-St Jeor BMR -> TDEE -> Target Calories & Macro Split in grams) with interactive sliders/inputs allowing the user to fine-tune their daily Calorie and Protein/Carbs/Fat targets before saving to `profiles` and logging their starting weight into `weight_logs`.
3. **`src/app/progress/page.tsx` & `src/components/WeightChart.tsx`**:
   - **Weight Log Card:** Quick input to log today's weight (`kg`) into Supabase `weight_logs`, displaying `Starting Weight`, `Current Weight`, and `Total Change` badges.
   - **Weight Trend Line Chart (`Recharts`):** Smooth `LineChart` showing weight history over time (`7D`, `30D`, `90D`, `All` filter pills) with a dashed reference line for `Target Weight`.
   - **7-Day Calorie & Macro Consistency Chart (`Recharts`):** Stacked or grouped `BarChart` summarizing daily Protein, Carbs, and Fat intake over the last 7 days against the user's daily calorie goal line.
4. **`src/app/profile/page.tsx`**:
   - Displays user account info, current calculated BMR/TDEE stats, and an editable **Nutrition & Macro Goals** form (updating `profiles` in Supabase).
   - Includes a **"Recalculate Targets"** button (re-running the BMR/TDEE formula), a **PWA Install Guide** card explaining how to add the app to iOS/Android home screens, and a **Sign Out** button.

### 3. Code Quality Rules
- Ensure strict TypeScript compliance with zero `any` types.
- Handle empty chart states gracefully (e.g., if a user has only 1 weight entry so far, show a clean message encouraging a second log to draw the trend line).
- Ensure `BottomNav` highlights the active tab accurately across `/dashboard`, `/log-food`, `/progress`, and `/profile`.
