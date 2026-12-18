'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const routeUser = async () => {
      const supabase = getSupabaseBrowserClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !user) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed, age, height_cm, current_weight_kg')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      const typed = profile as Pick<
        Profile,
        'onboarding_completed' | 'age' | 'height_cm' | 'current_weight_kg'
      > | null;

      const hasStats = Boolean(
        typed?.onboarding_completed ||
          (typed?.age && typed?.height_cm && typed?.current_weight_kg)
      );

      router.replace(hasStats ? '/dashboard' : '/onboarding');
    };

    void routeUser();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="min-h-dvh bg-[#F7F7F5] flex flex-col items-center justify-center px-6">
      <div className="w-10 h-10 rounded-full border-2 border-neutral-200 border-t-emerald-700 animate-spin" />
      <p className="text-xs font-medium text-neutral-500 mt-3">Loading Nourish...</p>
    </main>
  );
}
