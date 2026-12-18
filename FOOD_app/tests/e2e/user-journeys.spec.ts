import { test, expect, type Page } from '@playwright/test';

interface MockDbState {
  profile: Record<string, unknown>;
  food_logs: Record<string, unknown>[];
  water_logs: Record<string, unknown>[];
  exercise_logs: Record<string, unknown>[];
  weight_logs: Record<string, unknown>[];
  custom_foods: Record<string, unknown>[];
  authenticated: boolean;
}

const TEST_USER = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'alex@nourish.test',
  app_metadata: { provider: 'email' },
  user_metadata: { full_name: 'Alex Morgan' },
  created_at: '2026-12-01T00:00:00.000Z',
};

const TEST_SESSION = {
  access_token: 'mock-access-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'mock-refresh-token',
  user: TEST_USER,
};

function getLocalToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLocalYesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function setupMockBackend(page: Page, initial?: Partial<MockDbState>): Promise<MockDbState> {
  const today = getLocalToday();
  const yesterday = getLocalYesterday();

  const state: MockDbState = {
    authenticated: true,
    profile: {
      id: TEST_USER.id,
      email: TEST_USER.email,
      full_name: 'Alex Morgan',
      gender: 'male',
      age: 28,
      height_cm: 175,
      current_weight_kg: 78,
      target_weight_kg: 72,
      activity_level: 'moderately_active',
      goal: 'lose',
      daily_calorie_goal: 2150,
      protein_goal_g: 188,
      carbs_goal_g: 188,
      fat_goal_g: 72,
      water_goal_ml: 2500,
      onboarding_completed: true,
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    food_logs: [
      {
        id: 'yest-1',
        user_id: TEST_USER.id,
        log_date: yesterday,
        meal_type: 'breakfast',
        food_name: 'Yesterday Rolled Oats',
        brand: 'Quaker',
        barcode: null,
        serving_qty: 1,
        serving_unit: '80g',
        calories: 300,
        protein: 10,
        carbs: 54,
        fat: 5,
        fiber: 8,
        created_at: '2026-12-17T08:00:00.000Z',
      },
    ],
    water_logs: [],
    exercise_logs: [],
    weight_logs: [
      {
        id: 'w-1',
        user_id: TEST_USER.id,
        weight_kg: 79.0,
        logged_at: yesterday,
        created_at: '2026-12-17T07:00:00.000Z',
      },
    ],
    custom_foods: [],
    ...initial,
  };

  let idCounter = 100;

  // Seed Supabase browser session cookie when starting already authenticated
  if (state.authenticated) {
    await page.context().addCookies([
      {
        name: 'sb-mock-supabase-auth-token',
        value: `base64-${Buffer.from(JSON.stringify(TEST_SESSION)).toString('base64')}`,
        domain: '127.0.0.1',
        path: '/',
      },
    ]);
  }

  // Intercept Supabase Auth & REST endpoints
  await page.route('https://mock-supabase.local/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const path = url.pathname;
    const accept = request.headers()['accept'] || '';
    const wantsSingleObject = accept.includes('application/vnd.pgrst.object+json');

    // Auth endpoints
    if (path.startsWith('/auth/v1/')) {
      if (path.endsWith('/signup') || path.endsWith('/token')) {
        state.authenticated = true;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(TEST_SESSION),
        });
      }
      if (path.endsWith('/user')) {
        if (!state.authenticated) {
          return route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'unauthorized' }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(TEST_USER),
        });
      }
      if (path.endsWith('/logout')) {
        state.authenticated = false;
        return route.fulfill({ status: 204, body: '' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    }

    // REST endpoints
    if (path.startsWith('/rest/v1/')) {
      const table = path.replace('/rest/v1/', '');

      // PROFILES
      if (table === 'profiles') {
        if (method === 'GET') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? state.profile : [state.profile]),
          });
        }
        if (method === 'POST' || method === 'PATCH') {
          const body = request.postDataJSON() as Record<string, unknown>;
          const updateObj = Array.isArray(body) ? (body[0] as Record<string, unknown>) : body;
          state.profile = { ...state.profile, ...updateObj };
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? state.profile : [state.profile]),
          });
        }
      }

      // FOOD LOGS
      if (table === 'food_logs') {
        if (method === 'GET') {
          let rows = [...state.food_logs];
          const logDateEq = url.searchParams.get('log_date');
          if (logDateEq?.startsWith('eq.')) {
            const target = logDateEq.slice(3);
            rows = rows.filter((r) => r.log_date === target);
          }
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(rows),
          });
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown> | Record<string, unknown>[];
          const items = Array.isArray(body) ? body : [body];
          const created = items.map((item) => ({
            id: `food-${++idCounter}`,
            created_at: new Date().toISOString(),
            ...item,
          }));
          state.food_logs.push(...created);
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? created[0] : created),
          });
        }
        if (method === 'DELETE') {
          const idParam = url.searchParams.get('id');
          if (idParam?.startsWith('eq.')) {
            const targetId = idParam.slice(3);
            state.food_logs = state.food_logs.filter((r) => r.id !== targetId);
          }
          return route.fulfill({ status: 204, body: '' });
        }
      }

      // WATER LOGS
      if (table === 'water_logs') {
        if (method === 'GET') {
          const dateEq = url.searchParams.get('log_date')?.replace('eq.', '') || today;
          const found = state.water_logs.find((r) => r.log_date === dateEq) ?? null;
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? found : found ? [found] : []),
          });
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown>;
          const row = Array.isArray(body) ? (body[0] as Record<string, unknown>) : body;
          const existingIdx = state.water_logs.findIndex((r) => r.log_date === row.log_date);
          const saved = { id: `water-${++idCounter}`, updated_at: new Date().toISOString(), ...row };
          if (existingIdx >= 0) {
            state.water_logs[existingIdx] = saved;
          } else {
            state.water_logs.push(saved);
          }
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? saved : [saved]),
          });
        }
      }

      // EXERCISE LOGS
      if (table === 'exercise_logs') {
        if (method === 'GET') {
          const dateEq = url.searchParams.get('log_date')?.replace('eq.', '');
          const rows = dateEq
            ? state.exercise_logs.filter((r) => r.log_date === dateEq)
            : state.exercise_logs;
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(rows),
          });
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown>;
          const row = Array.isArray(body) ? (body[0] as Record<string, unknown>) : body;
          const saved = { id: `ex-${++idCounter}`, created_at: new Date().toISOString(), ...row };
          state.exercise_logs.push(saved);
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? saved : [saved]),
          });
        }
      }

      // WEIGHT LOGS
      if (table === 'weight_logs') {
        if (method === 'GET') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(state.weight_logs),
          });
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown>;
          const row = Array.isArray(body) ? (body[0] as Record<string, unknown>) : body;
          const existingIdx = state.weight_logs.findIndex((r) => r.logged_at === row.logged_at);
          const saved = { id: `w-${++idCounter}`, created_at: new Date().toISOString(), ...row };
          if (existingIdx >= 0) {
            state.weight_logs[existingIdx] = saved;
          } else {
            state.weight_logs.push(saved);
          }
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? saved : [saved]),
          });
        }
      }

      // CUSTOM FOODS
      if (table === 'custom_foods') {
        if (method === 'GET') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(state.custom_foods),
          });
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown>;
          const row = Array.isArray(body) ? (body[0] as Record<string, unknown>) : body;
          const saved = { id: `cf-${++idCounter}`, created_at: new Date().toISOString(), ...row };
          state.custom_foods.push(saved);
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(wantsSingleObject ? saved : [saved]),
          });
        }
      }
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });

  // Intercept Open Food Facts search and barcode endpoints
  await page.route('https://world.openfoodfacts.org/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/cgi/search.pl')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          count: 1,
          products: [
            {
              code: '111222333',
              product_name: 'Greek Yogurt Plain',
              brands: 'Fage',
              serving_quantity: 170,
              serving_size: '170g',
              nutriments: {
                'energy-kcal_serving': 100,
                proteins_serving: 18,
                carbohydrates_serving: 5,
                fat_serving: 0,
                fiber_serving: 0,
              },
            },
          ],
        }),
      });
    }
    if (url.includes('/api/v2/product/3017620422003.json')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 1,
          code: '3017620422003',
          product: {
            code: '3017620422003',
            product_name: 'Hazelnut Spread',
            brands: 'Nutella',
            serving_quantity: 37,
            serving_size: '37g',
            nutriments: {
              'energy-kcal_serving': 200,
              proteins_serving: 2,
              carbohydrates_serving: 22,
              fat_serving: 12,
              fiber_serving: 1,
            },
          },
        }),
      });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"status":0}' });
  });

  return state;
}

test.describe('Nourish Mobile E2E User Journeys (390x844)', () => {
  test('Journey 1: New User Sign Up -> 3-Step BMR/TDEE Onboarding -> Dashboard', async ({ page }) => {
    await setupMockBackend(page, {
      authenticated: false,
      profile: {
        id: TEST_USER.id,
        email: TEST_USER.email,
        onboarding_completed: false,
        daily_calorie_goal: 2000,
        protein_goal_g: 150,
        carbs_goal_g: 200,
        fat_goal_g: 65,
        water_goal_ml: 2500,
      },
    });

    await page.goto('/login');
    await page.getByTestId('tab-signup').click();
    await page.getByTestId('auth-email-input').fill('alex@nourish.test');
    await page.getByTestId('auth-password-input').fill('securepass123');
    await page.getByTestId('auth-submit-btn').click();

    await expect(page).toHaveURL(/\/onboarding/);

    // Step 1: Body Metrics
    await page.getByTestId('gender-male').click();
    await page.getByTestId('ob-age-input').fill('30');
    await page.getByTestId('ob-height-input').fill('180');
    await page.getByTestId('ob-current-weight-input').fill('80');
    await page.getByTestId('ob-target-weight-input').fill('75');
    await page.getByTestId('ob-next-step1').click();

    // Step 2: Activity & Goal
    await page.getByTestId('activity-moderately_active').click();
    await page.getByTestId('goal-lose').click();
    await page.getByTestId('ob-next-step2').click();

    // Step 3: Verify calculated plan (BMR=1780, TDEE=2759, Lose=-500 -> 2,259 kcal)
    await expect(page.getByTestId('ob-calculated-calories')).toContainText('2,259');
    await page.getByTestId('ob-finish-btn').click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('calorie-goal-value')).toHaveText('2,259');
    await expect(page.getByTestId('remaining-calories')).toHaveText('2,259');
  });

  test('Journey 2: Food Search (1.5x Lunch) + Barcode Manual Fallback (Dinner) -> Diary Math', async ({
    page,
  }) => {
    await setupMockBackend(page);
    await page.goto('/dashboard');

    await expect(page.getByTestId('remaining-calories')).toHaveText('2,150');

    // Add Lunch via Open Food Facts search with 1.5x multiplier
    await page.getByTestId('add-food-lunch').click();
    await expect(page).toHaveURL(/\/log-food\?meal=lunch/);

    await page.getByTestId('food-search-input').fill('Greek Yogurt');
    await page.getByTestId('food-result-card').first().click();

    await page.getByTestId('multiplier-pill-1.5').click();
    await expect(page.getByTestId('scaled-calories')).toContainText('150');
    await expect(page.getByTestId('scaled-protein')).toHaveText('27g');
    await page.getByTestId('confirm-add-food-btn').click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('food-calories-value')).toHaveText('150');
    await expect(page.getByTestId('remaining-calories')).toHaveText('2,000');

    // Add Dinner via Barcode Scanner manual fallback
    await page.getByTestId('add-food-dinner').click();
    await expect(page).toHaveURL(/\/log-food\?meal=dinner/);

    await page.getByTestId('open-barcode-scanner').click();
    await page.getByTestId('manual-barcode-input').fill('3017620422003');
    await page.getByTestId('manual-barcode-submit').click();

    await expect(page.getByTestId('scaled-calories')).toContainText('200');
    await page.getByTestId('confirm-add-food-btn').click();

    // Total food = 150 + 200 = 350; Remaining = 2150 - 350 = 1800
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('food-calories-value')).toHaveText('350');
    await expect(page.getByTestId('remaining-calories')).toHaveText('1,800');
    await expect(page.getByTestId('macro-bar-protein')).toContainText('29');
  });

  test('Journey 3: Water +250ml, Exercise Net Calories, Copy Yesterday & Delete Food', async ({
    page,
  }) => {
    await setupMockBackend(page);
    await page.goto('/dashboard');

    // Water +250ml
    await page.getByTestId('water-plus-250').click();
    await expect(page.getByTestId('water-amount-value')).toContainText('250');

    // Log Exercise (+300 kcal burned -> Remaining increases from 2,150 to 2,450)
    await page.getByTestId('open-exercise-modal').click();
    await page.locator('#exercise-activity').fill('Morning Run');
    await page.locator('#exercise-duration').fill('35');
    await page.locator('#exercise-calories').fill('300');
    await page.getByTestId('submit-exercise-btn').click();

    await expect(page.getByTestId('exercise-calories-value')).toHaveText('+300');
    await expect(page.getByTestId('remaining-calories')).toHaveText('2,450');

    // Copy Yesterday's Meals (300 kcal oats -> Remaining = 2150 - 300 + 300 = 2,150)
    await page.getByTestId('open-quick-add').click();
    await page.getByTestId('copy-yesterday-btn').click();

    await expect(page.getByTestId('meal-section-breakfast')).toContainText('Yesterday Rolled Oats');
    await expect(page.getByTestId('remaining-calories')).toHaveText('2,150');

    // Delete the copied food item -> Remaining returns to 2,450
    await page.getByRole('button', { name: 'Delete Yesterday Rolled Oats' }).click();
    await expect(page.getByTestId('meal-section-breakfast')).not.toContainText(
      'Yesterday Rolled Oats'
    );
    await expect(page.getByTestId('remaining-calories')).toHaveText('2,450');
  });

  test('Journey 4: Log Weight & Render WeightChart + Update Calorie Goal in Profile', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await setupMockBackend(page);
    await page.goto('/progress');

    await page.getByTestId('weight-log-input').fill('77.8');
    await page.getByTestId('weight-log-submit').click();

    await expect(page.getByTestId('current-weight-value')).toHaveText('77.8 kg');
    await expect(page.getByTestId('weight-chart-card')).toBeVisible();
    await expect(page.getByTestId('weight-chart-card').locator('svg').first()).toBeVisible();

    // Update Calorie Goal in Profile -> Verify Dashboard reflects new target
    await page.goto('/profile');
    await page.getByTestId('profile-calorie-input').fill('1950');
    await page.getByTestId('profile-save-goals-btn').click();

    await page.goto('/dashboard');
    await expect(page.getByTestId('calorie-goal-value')).toHaveText('1,950');
    await expect(page.getByTestId('remaining-calories')).toHaveText('1,950');

    expect(consoleErrors).toEqual([]);
  });
});
