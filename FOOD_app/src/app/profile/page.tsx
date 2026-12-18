'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  LogOut,
  RefreshCw,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  calculateBMR,
  calculateNutritionTargets,
  calculateTDEE,
  getSafeCalorieFloor,
} from '@/lib/nutrition';
import type { Profile } from '@/types/database';
import { BottomNav } from '@/components/BottomNav';

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [calorieGoal, setCalorieGoal] = useState('2000');
  const [proteinGoal, setProteinGoal] = useState('150');
  const [carbsGoal, setCarbsGoal] = useState('200');
  const [fatGoal, setFatGoal] = useState('65');
  const [waterGoal, setWaterGoal] = useState('2500');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    setLoading(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace('/login');
        return;
      }

      setUserEmail(user.email ?? '');

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        const p = data as Profile;
        setProfile(p);
        setCalorieGoal(String(p.daily_calorie_goal));
        setProteinGoal(String(p.protein_goal_g));
        setCarbsGoal(String(p.carbs_goal_g));
        setFatGoal(String(p.fat_goal_g));
        setWaterGoal(String(p.water_goal_ml));
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const safeFloor = getSafeCalorieFloor(profile?.gender);
  const numericCalorieGoal = Number(calorieGoal) || 0;
  const isBelowSafeFloor = numericCalorieGoal > 0 && numericCalorieGoal < safeFloor;

  const metabolicStats = useMemo(() => {
    if (
      !profile ||
      !profile.gender ||
      !profile.age ||
      !profile.height_cm ||
      !profile.current_weight_kg
    ) {
      return null;
    }
    const bmr = calculateBMR({
      gender: profile.gender,
      age: profile.age,
      heightCm: Number(profile.height_cm),
      weightKg: Number(profile.current_weight_kg),
    });
    const tdee = calculateTDEE(bmr, profile.activity_level);
    return { bmr, tdee };
  }, [profile]);

  const handleRecalculate = () => {
    if (
      !profile ||
      !profile.gender ||
      !profile.age ||
      !profile.height_cm ||
      !profile.current_weight_kg
    ) {
      router.push('/onboarding');
      return;
    }

    const targets = calculateNutritionTargets({
      gender: profile.gender,
      age: profile.age,
      heightCm: Number(profile.height_cm),
      weightKg: Number(profile.current_weight_kg),
      activityLevel: profile.activity_level,
      goal: profile.goal,
    });

    setCalorieGoal(String(targets.dailyCalorieGoal));
    setProteinGoal(String(targets.proteinGoalG));
    setCarbsGoal(String(targets.carbsGoalG));
    setFatGoal(String(targets.fatGoalG));
    setToast('Targets recalculated from your stats');
    setTimeout(() => setToast(null), 2400);
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || saving) return;

    const enforcedCalories = Math.max(safeFloor, Math.round(Number(calorieGoal) || safeFloor));
    const pG = Math.max(0, Math.round(Number(proteinGoal) || 0));
    const cG = Math.max(0, Math.round(Number(carbsGoal) || 0));
    const fG = Math.max(0, Math.round(Number(fatGoal) || 0));
    const wMl = Math.min(10000, Math.max(500, Math.round(Number(waterGoal) || 2500)));

    setError(null);
    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          daily_calorie_goal: enforcedCalories,
          protein_goal_g: pG,
          carbs_goal_g: cG,
          fat_goal_g: fG,
          water_goal_ml: wMl,
        })
        .eq('id', profile.id);

      if (updateError) {
        setError('Could not update goals. Please try again.');
        return;
      }

      setCalorieGoal(String(enforcedCalories));
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              daily_calorie_goal: enforcedCalories,
              protein_goal_g: pG,
              carbs_goal_g: cG,
              fat_goal_g: fG,
              water_goal_ml: wMl,
            }
          : prev
      );
      setToast('Nutrition goals saved');
      setTimeout(() => setToast(null), 2400);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.replace('/login');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F7F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#F7F7F5]/95 border-b border-neutral-200/80">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-base font-semibold tracking-tight text-zinc-900">Profile</h1>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-rose-600"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
            {signingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {loading ? (
          <div className="space-y-4">
            <div className="h-28 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
            <div className="h-64 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Account & Metabolic Summary */}
            <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-zinc-700">
                  <UserIcon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 truncate">
                    {profile?.full_name || 'Nourish Member'}
                  </p>
                  <p className="text-xs text-neutral-500 truncate">{userEmail}</p>
                </div>
              </div>

              {metabolicStats && (
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-100">
                  <div className="rounded-xl bg-[#F7F7F5] p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      BMR
                    </p>
                    <p className="text-base font-semibold text-zinc-900 tabular-nums mt-0.5">
                      {metabolicStats.bmr.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-neutral-500">kcal</span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7F7F5] p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      TDEE
                    </p>
                    <p className="text-base font-semibold text-zinc-900 tabular-nums mt-0.5">
                      {metabolicStats.tdee.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-neutral-500">kcal</span>
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Editable Nutrition & Macro Goals */}
            <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-900">Nutrition & Macro Goals</h2>
                <button
                  type="button"
                  onClick={handleRecalculate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Recalculate
                </button>
              </div>

              <form onSubmit={handleSaveGoals} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="profile-calories"
                    className="block text-xs font-medium text-neutral-600 mb-1"
                  >
                    Daily Calorie Goal (kcal)
                  </label>
                  <input
                    id="profile-calories"
                    data-testid="profile-calorie-input"
                    type="number"
                    min="800"
                    max="10000"
                    value={calorieGoal}
                    onChange={(e) => setCalorieGoal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    required
                  />
                </div>

                {isBelowSafeFloor && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-900">
                      Minimum safe daily calorie intake is{' '}
                      <strong className="tabular-nums">{safeFloor.toLocaleString()} kcal</strong>.
                      Saving will clamp to this safe floor.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="profile-protein"
                      className="block text-[11px] font-medium text-blue-700 mb-1"
                    >
                      Protein (g)
                    </label>
                    <input
                      id="profile-protein"
                      type="number"
                      min="0"
                      value={proteinGoal}
                      onChange={(e) => setProteinGoal(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-carbs"
                      className="block text-[11px] font-medium text-amber-700 mb-1"
                    >
                      Carbs (g)
                    </label>
                    <input
                      id="profile-carbs"
                      type="number"
                      min="0"
                      value={carbsGoal}
                      onChange={(e) => setCarbsGoal(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-fat"
                      className="block text-[11px] font-medium text-orange-700 mb-1"
                    >
                      Fat (g)
                    </label>
                    <input
                      id="profile-fat"
                      type="number"
                      min="0"
                      value={fatGoal}
                      onChange={(e) => setFatGoal(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-water"
                    className="block text-xs font-medium text-neutral-600 mb-1"
                  >
                    Daily Water Goal (ml)
                  </label>
                  <input
                    id="profile-water"
                    type="number"
                    min="500"
                    max="10000"
                    step="100"
                    value={waterGoal}
                    onChange={(e) => setWaterGoal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                  />
                </div>

                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={saving}
                  data-testid="profile-save-goals-btn"
                  className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
                >
                  {saving ? 'Saving...' : 'Save Goals'}
                </button>
              </form>
            </section>

            {/* PWA Install Guide */}
            <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
                <h2 className="text-sm font-semibold text-zinc-900">Install on Home Screen</h2>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                <strong>iOS (Safari):</strong> Tap the Share button at the bottom of Safari, then
                select <strong>Add to Home Screen</strong>.
              </p>
              <p className="text-xs text-neutral-600 leading-relaxed">
                <strong>Android (Chrome):</strong> Tap the menu icon in the top right, then select{' '}
                <strong>Install App</strong> or <strong>Add to Home screen</strong>.
              </p>
            </section>
          </>
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-medium shadow-card"
        >
          {toast}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
