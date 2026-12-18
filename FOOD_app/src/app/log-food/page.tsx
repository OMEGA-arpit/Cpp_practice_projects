'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Plus, ScanBarcode, Search } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  formatLocalDate,
  isValidLocalDateString,
  searchOpenFoodFacts,
} from '@/lib/nutrition';
import type {
  CustomFood,
  FoodLog,
  MealType,
  NormalizedFoodItem,
} from '@/types/database';
import { BarcodeScannerModal } from '@/components/BarcodeScannerModal';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { CreateCustomFoodModal } from '@/components/CreateCustomFoodModal';
import { BottomNav } from '@/components/BottomNav';

type ActiveTab = 'search' | 'my_foods' | 'recent';

const VALID_MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

function parseMealParam(raw: string | null): MealType {
  if (raw && VALID_MEALS.includes(raw as MealType)) {
    return raw as MealType;
  }
  return 'breakfast';
}

function LogFoodContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mealType, setMealType] = useState<MealType>(() =>
    parseMealParam(searchParams.get('meal'))
  );
  const [logDate, setLogDate] = useState<string>(() => {
    const rawDate = searchParams.get('date');
    return isValidLocalDateString(rawDate) ? rawDate : formatLocalDate();
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NormalizedFoodItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);
  const [customFoods, setCustomFoods] = useState<NormalizedFoodItem[]>([]);
  const [recentFoods, setRecentFoods] = useState<NormalizedFoodItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);

  const [selectedFood, setSelectedFood] = useState<NormalizedFoodItem | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [prefillBarcode, setPrefillBarcode] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const rawMeal = searchParams.get('meal');
    const rawDate = searchParams.get('date');
    if (rawMeal) setMealType(parseMealParam(rawMeal));
    if (isValidLocalDateString(rawDate)) setLogDate(rawDate);
  }, [searchParams]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const loadUserLibrary = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    setLoadingLibrary(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace('/login');
        return;
      }

      setUserId(user.id);

      const [customRes, recentRes] = await Promise.all([
        supabase
          .from('custom_foods')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('food_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(60),
      ]);

      const mappedCustom: NormalizedFoodItem[] = (
        (customRes.data as CustomFood[] | null) ?? []
      ).map((item) => ({
        id: item.id,
        food_name: item.food_name,
        brand: item.brand,
        barcode: item.barcode,
        serving_size: Number(item.serving_size || 1),
        serving_unit: item.serving_unit || 'serving',
        calories: Number(item.calories || 0),
        protein: Number(item.protein || 0),
        carbs: Number(item.carbs || 0),
        fat: Number(item.fat || 0),
        fiber: Number(item.fiber || 0),
        source: 'custom',
      }));
      setCustomFoods(mappedCustom);

      // Deduplicate last 20 unique foods logged
      const seen = new Set<string>();
      const uniqueRecent: NormalizedFoodItem[] = [];
      for (const row of (recentRes.data as FoodLog[] | null) ?? []) {
        const key = `${row.food_name.toLowerCase()}::${(row.brand ?? '').toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const qty = Math.max(0.01, Number(row.serving_qty || 1));
        uniqueRecent.push({
          id: row.id,
          food_name: row.food_name,
          brand: row.brand,
          barcode: row.barcode,
          serving_size: 1,
          serving_unit: row.serving_unit || 'serving',
          calories: Math.round(Number(row.calories || 0) / qty),
          protein: Math.round((Number(row.protein || 0) / qty) * 10) / 10,
          carbs: Math.round((Number(row.carbs || 0) / qty) * 10) / 10,
          fat: Math.round((Number(row.fat || 0) / qty) * 10) / 10,
          fiber: Math.round((Number(row.fiber || 0) / qty) * 10) / 10,
          source: 'recent',
        });
        if (uniqueRecent.length >= 20) break;
      }
      setRecentFoods(uniqueRecent);
    } finally {
      setLoadingLibrary(false);
    }
  }, [router]);

  useEffect(() => {
    void loadUserLibrary();
  }, [loadUserLibrary]);

  // 400ms debounced Open Food Facts search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      setHasSearched(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const items = await searchOpenFoodFacts(trimmed, 20);
      if (!cancelled) {
        setSearchResults(items);
        setSearching(false);
        setHasSearched(true);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleConfirmLog = async (payload: {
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
  }) => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('food_logs').insert({
      user_id: userId,
      log_date: logDate,
      meal_type: mealType,
      ...payload,
    });

    if (error) {
      showToast('Failed to log food. Please try again.');
      return;
    }

    setSelectedFood(null);
    showToast(`Added ${payload.food_name}`);
    router.push(`/dashboard?date=${logDate}`);
  };

  const handleCreateCustomFood = async (
    payload: {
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
    },
    logImmediately: boolean
  ) => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();

    const { data, error } = await supabase
      .from('custom_foods')
      .insert({
        user_id: userId,
        ...payload,
      })
      .select('*')
      .single();

    if (error || !data) {
      showToast('Could not save custom food.');
      return;
    }

    const created = data as CustomFood;
    const normalized: NormalizedFoodItem = {
      id: created.id,
      food_name: created.food_name,
      brand: created.brand,
      barcode: created.barcode,
      serving_size: Number(created.serving_size),
      serving_unit: created.serving_unit,
      calories: Number(created.calories),
      protein: Number(created.protein),
      carbs: Number(created.carbs),
      fat: Number(created.fat),
      fiber: Number(created.fiber),
      source: 'custom',
    };
    setCustomFoods((prev) => [normalized, ...prev]);

    if (logImmediately) {
      await handleConfirmLog({
        food_name: normalized.food_name,
        brand: normalized.brand,
        barcode: normalized.barcode,
        serving_qty: 1,
        serving_unit: `${normalized.serving_size}${normalized.serving_unit}`,
        calories: normalized.calories,
        protein: normalized.protein,
        carbs: normalized.carbs,
        fat: normalized.fat,
        fiber: normalized.fiber,
      });
    } else {
      showToast('Custom food saved');
      setActiveTab('my_foods');
    }
  };

  const renderFoodCard = (item: NormalizedFoodItem) => (
    <button
      key={item.id}
      type="button"
      data-testid="food-result-card"
      onClick={() => setSelectedFood(item)}
      className="w-full text-left bg-white rounded-2xl border border-neutral-200/80 shadow-card p-4 hover:border-neutral-300 active:scale-[0.98] transition-transform flex items-center justify-between gap-3"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-zinc-900 truncate">{item.food_name}</p>
        <p className="text-xs text-neutral-500 truncate mt-0.5">
          {item.brand ? `${item.brand} · ` : ''}
          {item.serving_size} {item.serving_unit}
        </p>
        <div className="flex items-center gap-2.5 mt-1.5 text-[11px] font-medium tabular-nums">
          <span className="text-blue-700">P {item.protein}g</span>
          <span className="text-amber-700">C {item.carbs}g</span>
          <span className="text-orange-700">F {item.fat}g</span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <span className="inline-block px-2.5 py-1 rounded-lg bg-[#F7F7F5] border border-neutral-200/80 text-xs font-semibold text-zinc-900 tabular-nums">
          {Math.round(item.calories)} kcal
        </span>
      </div>
    </button>
  );

  return (
    <div className="min-h-dvh bg-[#F7F7F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#F7F7F5]/95 border-b border-neutral-200/80">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push(`/dashboard?date=${logDate}`)}
            aria-label="Back to dashboard"
            className="h-9 w-9 rounded-full bg-white border border-neutral-200/80 flex items-center justify-center text-zinc-700 hover:bg-neutral-100"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          </button>

          <select
            aria-label="Select meal"
            data-testid="meal-selector"
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
            className="px-3.5 py-1.5 rounded-full bg-white border border-neutral-200/80 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-zinc-900"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snacks">Snacks</option>
          </select>

          <span className="text-xs font-medium text-neutral-500 tabular-nums">
            {logDate}
          </span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {/* Tabs */}
        <div className="grid grid-cols-3 p-1 rounded-xl bg-neutral-200/60">
          {(
            [
              { id: 'search', label: 'Search' },
              { id: 'my_foods', label: 'My Foods' },
              { id: 'recent', label: 'Recent' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-zinc-900 shadow-card'
                  : 'text-neutral-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* SEARCH TAB */}
        {activeTab === 'search' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  data-testid="food-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search foods (e.g., Greek yogurt, oats)"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-neutral-200/80 text-sm text-zinc-900 placeholder:text-neutral-400 focus:outline-none focus:border-zinc-900"
                />
              </div>

              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                data-testid="open-barcode-scanner"
                aria-label="Scan barcode"
                className="h-11 w-11 shrink-0 rounded-xl bg-zinc-900 text-white flex items-center justify-center hover:bg-zinc-800 active:scale-[0.96] transition-transform"
              >
                <ScanBarcode className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            {searching && (
              <div className="space-y-2.5" aria-label="Searching foods">
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
              </div>
            )}

            {!searching && searchResults.length > 0 && (
              <div className="space-y-2.5">{searchResults.map(renderFoodCard)}</div>
            )}

            {!searching && hasSearched && searchResults.length === 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 text-center space-y-3">
                <p className="text-sm font-medium text-zinc-900">
                  No matches found for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="text-xs text-neutral-500">
                  Try a simpler keyword, scan the package barcode, or create a custom food.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPrefillBarcode(null);
                    setCreateModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  Create Custom Food
                </button>
              </div>
            )}

            {!searching && !hasSearched && (
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 text-center space-y-1.5">
                <p className="text-sm font-medium text-zinc-900">
                  Search Open Food Facts or scan a barcode
                </p>
                <p className="text-xs text-neutral-500">
                  Type a food name above or tap the barcode button to look up packaged items.
                </p>
              </div>
            )}
          </div>
        )}

        {/* MY FOODS TAB */}
        {activeTab === 'my_foods' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setPrefillBarcode(null);
                setCreateModalOpen(true);
              }}
              data-testid="create-custom-food-btn"
              className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              Create New Food
            </button>

            {loadingLibrary ? (
              <div className="space-y-2.5">
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
              </div>
            ) : customFoods.length > 0 ? (
              <div className="space-y-2.5">{customFoods.map(renderFoodCard)}</div>
            ) : (
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 text-center">
                <p className="text-sm font-medium text-zinc-900">No custom foods yet</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Save home-cooked meals or favorite local products for one-tap logging.
                </p>
              </div>
            )}
          </div>
        )}

        {/* RECENT TAB */}
        {activeTab === 'recent' && (
          <div className="space-y-2.5">
            {loadingLibrary ? (
              <div className="space-y-2.5">
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
                <div className="h-20 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
              </div>
            ) : recentFoods.length > 0 ? (
              recentFoods.map(renderFoodCard)
            ) : (
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 text-center">
                <p className="text-sm font-medium text-zinc-900">No recent foods yet</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Your last 20 unique foods will appear here for quick re-logging.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onFoodFound={(food) => setSelectedFood(food)}
        onNotFoundCreateCustom={(code) => {
          setPrefillBarcode(code);
          setCreateModalOpen(true);
        }}
      />

      <FoodDetailModal
        food={selectedFood}
        mealType={mealType}
        logDate={logDate}
        onClose={() => setSelectedFood(null)}
        onConfirmLog={handleConfirmLog}
      />

      <CreateCustomFoodModal
        open={createModalOpen}
        initialBarcode={prefillBarcode}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateCustomFood}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-medium shadow-card"
        >
          {toast}
        </div>
      )}

      <BottomNav activeDate={logDate} />
    </div>
  );
}

export default function LogFoodPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F7F7F5] flex items-center justify-center text-xs text-neutral-500">
          Loading food logger...
        </div>
      }
    >
      <LogFoodContent />
    </Suspense>
  );
}
