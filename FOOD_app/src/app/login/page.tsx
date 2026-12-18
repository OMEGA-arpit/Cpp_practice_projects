'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

type AuthMode = 'signin' | 'signup';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.replace('/onboarding');
        } else {
          setInfoMessage(
            'Account created. Check your inbox to confirm your email, then sign in.'
          );
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError || !data.user) {
          setError(signInError?.message || 'Unable to sign in. Check your credentials.');
          return;
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed, age, height_cm, current_weight_kg')
          .eq('id', data.user.id)
          .maybeSingle();

        const typed = profile as Pick<
          Profile,
          'onboarding_completed' | 'age' | 'height_cm' | 'current_weight_kg'
        > | null;

        const hasStats = Boolean(
          typed?.onboarding_completed ||
            (typed?.age && typed?.height_cm && typed?.current_weight_kg)
        );
        router.replace(hasStats ? '/dashboard' : '/onboarding');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const supabase = getSupabaseBrowserClient();
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (oauthError) {
      setError(oauthError.message);
    }
  };

  return (
    <main className="min-h-dvh bg-[#F7F7F5] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-zinc-900 flex items-center justify-center">
            <span className="w-5 h-5 rounded-full border-2 border-emerald-400" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Nourish</h1>
          <p className="text-sm text-neutral-500">
            Daily calories, macros, and weight trends in one calm place.
          </p>
        </div>

        <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-6 space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-neutral-100">
            <button
              type="button"
              data-testid="tab-signin"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-zinc-900 shadow-card'
                  : 'text-neutral-600 hover:text-zinc-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              data-testid="tab-signup"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-zinc-900 shadow-card'
                  : 'text-neutral-600 hover:text-zinc-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-email"
                  data-testid="auth-email-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-password"
                  data-testid="auth-password-input"
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {error}
              </p>
            )}
            {infoMessage && (
              <p role="status" className="text-xs font-medium text-emerald-700">
                {infoMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="auth-submit-btn"
              className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
            >
              {submitting
                ? mode === 'signup'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2.5 text-[11px] uppercase tracking-wider text-neutral-400">
                or
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-zinc-900 hover:bg-neutral-50 active:scale-[0.98] transition-transform"
          >
            Continue with Google
          </button>
        </section>
      </div>
    </main>
  );
}
