import type {
  ActivityLevel,
  FitnessGoal,
  Gender,
  NormalizedFoodItem,
  NutritionTargets,
  OpenFoodFactsBarcodeResponse,
  OpenFoodFactsProduct,
  OpenFoodFactsSearchResponse,
} from '@/types/database';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

const GOAL_CALORIE_DELTAS: Record<FitnessGoal, number> = {
  lose: -500,
  maintain: 0,
  gain: 300,
};

export const SAFE_CALORIE_FLOOR_FEMALE = 1200;
export const SAFE_CALORIE_FLOOR_MALE = 1500;
export const SAFE_CALORIE_FLOOR_OTHER = 1350;

export const MIN_BODY_WEIGHT_KG = 25;
export const MAX_BODY_WEIGHT_KG = 400;
export const MIN_HEIGHT_CM = 100;
export const MAX_HEIGHT_CM = 260;
export const MIN_AGE = 13;
export const MAX_AGE = 120;

export function getSafeCalorieFloor(gender: Gender | null | undefined): number {
  if (gender === 'male') return SAFE_CALORIE_FLOOR_MALE;
  if (gender === 'female') return SAFE_CALORIE_FLOOR_FEMALE;
  return SAFE_CALORIE_FLOOR_OTHER;
}

/**
 * Safely parse a numeric value from unknown/dirty API or user input.
 * Clamps NaN, Infinity, null, undefined, and negative numbers to 0.
 */
export function sanitizeNonNegativeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return fallback;
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0) return fallback;
    return parsed;
  }
  return fallback;
}

export function roundToOneDecimal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

/**
 * Clamp body metrics to physiologically safe bounds.
 */
export function clampBodyMetrics(params: {
  weightKg: number;
  heightCm: number;
  age: number;
}): { weightKg: number; heightCm: number; age: number } {
  const weightKg = Math.min(
    MAX_BODY_WEIGHT_KG,
    Math.max(MIN_BODY_WEIGHT_KG, sanitizeNonNegativeNumber(params.weightKg, 70))
  );
  const heightCm = Math.min(
    MAX_HEIGHT_CM,
    Math.max(MIN_HEIGHT_CM, sanitizeNonNegativeNumber(params.heightCm, 170))
  );
  const age = Math.min(
    MAX_AGE,
    Math.max(MIN_AGE, Math.round(sanitizeNonNegativeNumber(params.age, 28)))
  );
  return { weightKg, heightCm, age };
}

/**
 * Mifflin-St Jeor BMR equation.
 * Male:   10 * weight(kg) + 6.25 * height(cm) - 5 * age + 5
 * Female: 10 * weight(kg) + 6.25 * height(cm) - 5 * age - 161
 * Other:  midpoint (-78)
 */
export function calculateBMR(params: {
  gender: Gender;
  weightKg: number;
  heightCm: number;
  age: number;
}): number {
  const { weightKg, heightCm, age } = clampBodyMetrics(params);
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (params.gender === 'male') return Math.round(base + 5);
  if (params.gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55;
  return Math.round(sanitizeNonNegativeNumber(bmr, 1600) * multiplier);
}

/**
 * Recommended macro splits in grams given a target daily calorie budget and goal.
 * Protein: 4 kcal/g, Carbs: 4 kcal/g, Fat: 9 kcal/g
 */
export function calculateMacroSplit(
  dailyCalories: number,
  goal: FitnessGoal
): { proteinGoalG: number; carbsGoalG: number; fatGoalG: number } {
  const calories = Math.max(SAFE_CALORIE_FLOOR_FEMALE, Math.round(sanitizeNonNegativeNumber(dailyCalories, 2000)));

  const ratios: Record<FitnessGoal, { protein: number; carbs: number; fat: number }> = {
    lose: { protein: 0.35, carbs: 0.35, fat: 0.3 },
    maintain: { protein: 0.3, carbs: 0.4, fat: 0.3 },
    gain: { protein: 0.3, carbs: 0.45, fat: 0.25 },
  };

  const split = ratios[goal] ?? ratios.maintain;
  return {
    proteinGoalG: Math.round((calories * split.protein) / 4),
    carbsGoalG: Math.round((calories * split.carbs) / 4),
    fatGoalG: Math.round((calories * split.fat) / 9),
  };
}

/**
 * Full nutrition target calculation with safe calorie floor enforcement
 * (1,200 kcal/day female, 1,500 kcal/day male, 1,350 kcal/day other).
 */
export function calculateNutritionTargets(params: {
  gender: Gender;
  weightKg: number;
  heightCm: number;
  age: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
}): NutritionTargets {
  const bmr = calculateBMR(params);
  const tdee = calculateTDEE(bmr, params.activityLevel);
  const safeFloorCalories = getSafeCalorieFloor(params.gender);
  const rawTarget = tdee + (GOAL_CALORIE_DELTAS[params.goal] ?? 0);
  const wasClampedToSafeFloor = rawTarget < safeFloorCalories;
  const dailyCalorieGoal = Math.max(safeFloorCalories, Math.round(rawTarget));
  const { proteinGoalG, carbsGoalG, fatGoalG } = calculateMacroSplit(dailyCalorieGoal, params.goal);

  return {
    bmr,
    tdee,
    dailyCalorieGoal,
    proteinGoalG,
    carbsGoalG,
    fatGoalG,
    wasClampedToSafeFloor,
    safeFloorCalories,
  };
}

/**
 * Scale a food item's macros by serving multiplier (e.g., 0.5x, 1.5x, 2.75x).
 * Clamps invalid or non-positive multipliers safely to 0.
 */
export function scaleFoodNutrition(
  food: Pick<NormalizedFoodItem, 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber'>,
  multiplier: number
): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
} {
  const safeMultiplier = sanitizeNonNegativeNumber(multiplier, 0);
  return {
    calories: Math.round(sanitizeNonNegativeNumber(food.calories) * safeMultiplier),
    protein: roundToOneDecimal(sanitizeNonNegativeNumber(food.protein) * safeMultiplier),
    carbs: roundToOneDecimal(sanitizeNonNegativeNumber(food.carbs) * safeMultiplier),
    fat: roundToOneDecimal(sanitizeNonNegativeNumber(food.fat) * safeMultiplier),
    fiber: roundToOneDecimal(sanitizeNonNegativeNumber(food.fiber) * safeMultiplier),
  };
}

/**
 * Parse serving size metadata from an Open Food Facts product safely.
 */
function parseServingMeta(product: OpenFoodFactsProduct): {
  servingSize: number;
  servingUnit: string;
  usePerServing: boolean;
} {
  const qty = sanitizeNonNegativeNumber(product.serving_quantity, 0);
  const rawServingText = (product.serving_size ?? '').trim();

  if (qty > 0) {
    const unitMatch = rawServingText.match(/[a-zA-Z]+/);
    return {
      servingSize: roundToOneDecimal(qty),
      servingUnit: unitMatch ? unitMatch[0] : 'g',
      usePerServing: true,
    };
  }

  if (rawServingText) {
    const match = rawServingText.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
    if (match) {
      const parsedSize = sanitizeNonNegativeNumber(match[1], 0);
      if (parsedSize > 0) {
        return {
          servingSize: roundToOneDecimal(parsedSize),
          servingUnit: match[2] || 'g',
          usePerServing: true,
        };
      }
    }
  }

  return {
    servingSize: 100,
    servingUnit: 'g',
    usePerServing: false,
  };
}

/**
 * Normalize a raw Open Food Facts product into a clean, NaN-free NormalizedFoodItem.
 * Returns null if the product has no usable name at all.
 */
export function normalizeOpenFoodFactsProduct(
  product: OpenFoodFactsProduct | null | undefined,
  fallbackIndex = 0
): NormalizedFoodItem | null {
  if (!product || typeof product !== 'object') return null;

  const rawName = (
    product.product_name ||
    product.product_name_en ||
    product.generic_name ||
    ''
  ).trim();

  if (!rawName) return null;

  const nutriments = product.nutriments ?? {};
  const { servingSize, servingUnit, usePerServing } = parseServingMeta(product);

  const pickNutrient = (
    servingVal: number | string | null | undefined,
    per100Val: number | string | null | undefined,
    genericVal: number | string | null | undefined
  ): number => {
    if (usePerServing && servingVal !== undefined && servingVal !== null && servingVal !== '') {
      return sanitizeNonNegativeNumber(servingVal, 0);
    }
    if (per100Val !== undefined && per100Val !== null && per100Val !== '') {
      const per100 = sanitizeNonNegativeNumber(per100Val, 0);
      if (usePerServing && servingSize > 0 && servingSize !== 100) {
        return (per100 * servingSize) / 100;
      }
      return per100;
    }
    return sanitizeNonNegativeNumber(genericVal, 0);
  };

  const calories = Math.round(
    pickNutrient(
      nutriments['energy-kcal_serving'],
      nutriments['energy-kcal_100g'],
      nutriments['energy-kcal']
    )
  );
  const protein = roundToOneDecimal(
    pickNutrient(nutriments.proteins_serving, nutriments.proteins_100g, nutriments.proteins)
  );
  const carbs = roundToOneDecimal(
    pickNutrient(
      nutriments.carbohydrates_serving,
      nutriments.carbohydrates_100g,
      nutriments.carbohydrates
    )
  );
  const fat = roundToOneDecimal(
    pickNutrient(nutriments.fat_serving, nutriments.fat_100g, nutriments.fat)
  );
  const fiber = roundToOneDecimal(
    pickNutrient(nutriments.fiber_serving, nutriments.fiber_100g, nutriments.fiber)
  );

  const barcode = (product.code || product._id || '').trim() || null;
  const brand = (product.brands || '').split(',')[0]?.trim() || null;

  return {
    id: barcode ? `off-${barcode}` : `off-${fallbackIndex}-${rawName.slice(0, 16)}`,
    food_name: rawName,
    brand,
    barcode,
    serving_size: servingSize > 0 ? servingSize : 100,
    serving_unit: servingUnit || 'g',
    calories,
    protein,
    carbs,
    fat,
    fiber,
    source: 'open_food_facts',
  };
}

const OFF_TIMEOUT_MS = 8000;

async function fetchWithTimeout(url: string, timeoutMs = OFF_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Search Open Food Facts global database by text query.
 */
export async function searchOpenFoodFacts(
  query: string,
  pageSize = 20
): Promise<NormalizedFoodItem[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];

  const params = new URLSearchParams({
    search_terms: cleaned,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: String(pageSize),
    fields:
      'code,_id,product_name,product_name_en,generic_name,brands,serving_size,serving_quantity,nutriments',
  });

  try {
    const response = await fetchWithTimeout(
      `https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`
    );
    if (!response.ok) return [];

    const data = (await response.json()) as OpenFoodFactsSearchResponse;
    if (!Array.isArray(data.products)) return [];

    const results: NormalizedFoodItem[] = [];
    for (let i = 0; i < data.products.length; i += 1) {
      const normalized = normalizeOpenFoodFactsProduct(data.products[i], i);
      if (normalized) {
        results.push(normalized);
      }
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Fetch a single product by UPC/EAN barcode from Open Food Facts.
 */
export async function fetchFoodByBarcode(barcode: string): Promise<NormalizedFoodItem | null> {
  const cleaned = barcode.replace(/[^0-9a-zA-Z]/g, '').trim();
  if (!cleaned) return null;

  try {
    const response = await fetchWithTimeout(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleaned)}.json`
    );
    if (!response.ok) return null;

    const data = (await response.json()) as OpenFoodFactsBarcodeResponse;
    if (data.status === 0 || !data.product) return null;

    return normalizeOpenFoodFactsProduct({
      ...data.product,
      code: data.product.code || cleaned,
    });
  } catch {
    return null;
  }
}

// ============================================================================
// LOCAL TIMEZONE DATE UTILITIES (Avoids UTC midnight shift bugs)
// ============================================================================

/**
 * Format a Date object into the user's LOCAL calendar date string `YYYY-MM-DD`.
 * Never uses `toISOString().split('T')[0]`.
 */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse a `YYYY-MM-DD` string into a local-midnight Date object safely.
 */
export function parseLocalDate(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return new Date();
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, monthIndex, day, 0, 0, 0, 0);
}

/**
 * Shift a local `YYYY-MM-DD` string by `deltaDays` (e.g. -1 for yesterday, +1 for tomorrow).
 */
export function shiftLocalDate(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDate(d);
}

/**
 * Return a clean display label for a `YYYY-MM-DD` date string relative to `todayStr`.
 */
export function formatDisplayDate(dateStr: string, todayStr: string = formatLocalDate()): string {
  const date = parseLocalDate(dateStr);
  const shortMonthDay = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (dateStr === todayStr) return `Today, ${shortMonthDay}`;
  if (dateStr === shiftLocalDate(todayStr, -1)) return `Yesterday, ${shortMonthDay}`;
  if (dateStr === shiftLocalDate(todayStr, 1)) return `Tomorrow, ${shortMonthDay}`;

  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Validate whether a string is a strict `YYYY-MM-DD` calendar date.
 */
export function isValidLocalDateString(value: string | null | undefined): value is string {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseLocalDate(value);
  return formatLocalDate(parsed) === value;
}
