export type Gender = 'male' | 'female' | 'other';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active';

export type FitnessGoal = 'lose' | 'maintain' | 'gain';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  gender: Gender | null;
  age: number | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  activity_level: ActivityLevel;
  goal: FitnessGoal;
  daily_calorie_goal: number;
  protein_goal_g: number;
  carbs_goal_g: number;
  fat_goal_g: number;
  water_goal_ml: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomFood {
  id: string;
  user_id: string;
  food_name: string;
  brand: string | null;
  barcode: string | null;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  created_at: string;
}

export interface SavedMealIngredient {
  food_name: string;
  serving_qty: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface SavedMeal {
  id: string;
  user_id: string;
  meal_name: string;
  ingredients: SavedMealIngredient[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  total_fiber: number;
  created_at: string;
}

export interface FoodLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD (local date)
  meal_type: MealType;
  food_name: string;
  brand: string | null;
  barcode: string | null;
  serving_qty: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  created_at: string;
}

export interface WaterLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  amount_ml: number;
  updated_at: string;
}

export interface ExerciseLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  activity_name: string;
  duration_minutes: number;
  calories_burned: number;
  created_at: string;
}

export interface WeightLog {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_at: string; // YYYY-MM-DD
  created_at: string;
}

/**
 * Normalized food item used across Open Food Facts search, Barcode lookup,
 * Custom Foods, and Recent Foods before logging into `food_logs`.
 */
export interface NormalizedFoodItem {
  id: string;
  food_name: string;
  brand: string | null;
  barcode: string | null;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  source: 'open_food_facts' | 'custom' | 'recent';
}

/**
 * Raw Open Food Facts nutriments shape (partial & potentially malformed).
 */
export interface OpenFoodFactsNutriments {
  'energy-kcal_serving'?: number | string | null;
  'energy-kcal_100g'?: number | string | null;
  'energy-kcal'?: number | string | null;
  proteins_serving?: number | string | null;
  proteins_100g?: number | string | null;
  proteins?: number | string | null;
  carbohydrates_serving?: number | string | null;
  carbohydrates_100g?: number | string | null;
  carbohydrates?: number | string | null;
  fat_serving?: number | string | null;
  fat_100g?: number | string | null;
  fat?: number | string | null;
  fiber_serving?: number | string | null;
  fiber_100g?: number | string | null;
  fiber?: number | string | null;
}

export interface OpenFoodFactsProduct {
  code?: string | null;
  _id?: string | null;
  product_name?: string | null;
  product_name_en?: string | null;
  generic_name?: string | null;
  brands?: string | null;
  serving_size?: string | null;
  serving_quantity?: number | string | null;
  nutriments?: OpenFoodFactsNutriments | null;
}

export interface OpenFoodFactsSearchResponse {
  count?: number;
  page?: number;
  products?: OpenFoodFactsProduct[];
}

export interface OpenFoodFactsBarcodeResponse {
  code?: string;
  status?: number;
  status_verbose?: string;
  product?: OpenFoodFactsProduct | null;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  dailyCalorieGoal: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  wasClampedToSafeFloor: boolean;
  safeFloorCalories: number;
}
