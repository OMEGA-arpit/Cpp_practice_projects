# Project Structure — Nourish Calorie & Macro Tracker

```
FOOD_app/
├── .env.example                          # Environment variables template (Supabase URL + Anon Key)
├── BUILD_CHECKLIST.md                    # Milestone & deliverable tracker
├── PROJECT_STRUCTURE.md                  # This architecture map
├── QA_REPORT.md                          # Final QA verification report (Milestone 5)
├── next.config.mjs                       # Next.js 14 App Router configuration
├── package.json                          # Dependencies & scripts
├── postcss.config.mjs                    # PostCSS + Tailwind pipeline
├── tailwind.config.ts                    # Design system tokens (warm alabaster, tabular-nums)
├── tsconfig.json                         # Strict TypeScript compiler config
├── vitest.config.ts                      # Unit test runner config (Milestone 5)
├── playwright.config.ts                  # Mobile viewport E2E test config (Milestone 5)
│
├── public/
│   ├── manifest.json                     # PWA Web App Manifest for iOS/Android install
│   └── icons/
│       ├── icon-192.svg                  # 192x192 app icon
│       └── icon-512.svg                  # 512x512 app icon
│
├── supabase/
│   └── schema.sql                        # PostgreSQL schema, indexes, RLS policies & auth trigger
│
├── src/
│   ├── types/
│   │   └── database.ts                   # Strict TS interfaces matching schema.sql & Open Food Facts
│   │
│   ├── lib/
│   │   ├── nutrition.ts                  # Pure BMR/TDEE, safe floors, macro split, OFF API, local dates
│   │   └── supabase/
│   │       ├── client.ts                 # Browser Supabase client (@supabase/ssr)
│   │       └── server.ts                 # Server Component Supabase client (@supabase/ssr)
│   │
│   ├── components/
│   │   ├── BottomNav.tsx                 # Sticky mobile bottom navigation bar
│   │   ├── DateSelector.tsx              # Top date switcher (< Yesterday | Today | Tomorrow >)
│   │   ├── CalorieRingCard.tsx           # SVG Circular Calorie Ring + Protein/Carbs/Fat bars
│   │   ├── MealSectionCard.tsx           # Collapsible meal card (Breakfast/Lunch/Dinner/Snacks)
│   │   ├── WaterAndExerciseRow.tsx       # Water (+250/-250ml) & Exercise logger summary row
│   │   ├── QuickAddModal.tsx             # Slide-up Quick Add Calories & Copy Yesterday drawer
│   │   ├── BarcodeScannerModal.tsx       # html5-qrcode rear-camera scanner + manual barcode fallback
│   │   ├── FoodDetailModal.tsx           # Serving multiplier drawer with live macro recalculation
│   │   ├── CreateCustomFoodModal.tsx     # Create custom food + optional immediate diary log
│   │   ├── WeightChart.tsx               # Recharts Weight Trend LineChart (7D/30D/90D/All)
│   │   └── MacroHistoryChart.tsx         # Recharts 7-day Calorie & Macro Consistency BarChart
│   │
│   └── app/
│       ├── layout.tsx                    # Root layout, PWA metadata, viewport & typography
│       ├── globals.css                   # Tailwind directives & tabular-nums utility rules
│       ├── page.tsx                      # Root session router (/login -> /onboarding -> /dashboard)
│       ├── login/
│       │   └── page.tsx                  # Email/Password Sign In & Sign Up + Google OAuth
│       ├── onboarding/
│       │   └── page.tsx                  # 3-step BMR/TDEE onboarding wizard with safe calorie floors
│       ├── dashboard/
│       │   └── page.tsx                  # Main mobile-first daily food diary & calorie ring
│       ├── log-food/
│       │   └── page.tsx                  # Search (Open Food Facts), My Foods, Recent & Barcode
│       ├── progress/
│       │   └── page.tsx                  # Weight logger, Weight Trend & 7-Day Macro Consistency
│       └── profile/
│           └── page.tsx                  # BMR/TDEE stats, editable goals, PWA guide & Sign Out
│
└── tests/
    ├── unit/
    │   └── nutrition.test.ts             # Vitest unit tests for nutrition math, OFF parser & dates
    └── e2e/
        └── user-journeys.spec.ts         # Playwright mobile (390x844) end-to-end user journeys
```
