import { useState } from 'react';
import { formatSupabaseError, supabase } from '../lib/supabase';

interface AuthPageProps {
  onSignedIn: () => void;
  sessionError?: string;
}

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function AuthPage({ onSignedIn, sessionError }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleResendConfirmation = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMsg('Enter your email address first to resend the confirmation link.');
      return;
    }
    setResending(true);
    setErrorMsg('');
    setOkMsg('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        setErrorMsg(formatSupabaseError('Resend confirmation failed', error));
        return;
      }
      setOkMsg(`Confirmation email re-sent to ${normalizedEmail}. Check your inbox or spam.`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('Resend confirmation failed', err));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setOkMsg('');
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) {
          setErrorMsg(formatSupabaseError('Sign up failed', error));
          return;
        }

        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setErrorMsg(
            'This email is already registered in Supabase Auth. Please sign in or reset your password.'
          );
          return;
        }

        if (data.session && data.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert(
              {
                id: data.user.id,
                email: data.user.email ?? normalizedEmail,
                role: 'student',
              },
              { onConflict: 'id' }
            )
            .select('id')
            .single();

          if (profileError) {
            setErrorMsg(formatSupabaseError('Profile creation failed', profileError));
            return;
          }

          onSignedIn();
          return;
        }

        if (data.user && !data.session) {
          setOkMsg(
            `User created in Supabase Auth (${data.user.email}). Please open the confirmation link sent to your email before signing in (or disable "Confirm email" in Supabase Authentication → Providers → Email for instant login).`
          );
          return;
        }

        setErrorMsg('Supabase signUp returned neither a user nor a session.');
        return;
      }

      if (mode === 'signin') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          setErrorMsg(formatSupabaseError('Sign in failed', error));
          return;
        }
        if (!data.session) {
          setErrorMsg('Supabase returned no active session after sign in.');
          return;
        }
        onSignedIn();
        return;
      }

      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setErrorMsg(formatSupabaseError('Password reset failed', error));
        return;
      }
      setOkMsg(`Password reset email sent to ${normalizedEmail}.`);
    } catch (err) {
      setErrorMsg(formatSupabaseError('Authentication request failed', err));
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'signup'
      ? 'Create your account'
      : mode === 'forgot'
        ? 'Reset your password'
        : 'Welcome back';

  const displayedError = errorMsg || sessionError || '';
  const showResend =
    displayedError.toLowerCase().includes('email not confirmed') ||
    okMsg.toLowerCase().includes('confirmation link');

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50/40 to-blue-100/50">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-3">
            <span className="inline-grid h-9 w-9 place-items-center rounded-xl bg-blue-600 font-display text-sm font-extrabold text-white">
              CC
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              Career Compass
            </span>
          </div>

          <h1 className="mt-5 text-balance font-display text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Find Your Direction. Build Your Future.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600">
            Map your skills against real career paths — tech and non-tech — see exactly what
            you’re missing, and follow a free roadmap with curated resources and YouTube video
            lectures to close the gap.
          </p>
        </div>

        <div className="w-full max-w-md justify-self-center rounded-2xl border border-blue-100 bg-white p-7 shadow-sm lg:col-span-5 lg:justify-self-end">
          <h2 className="font-display text-2xl font-bold text-slate-900">{heading}</h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </label>

            {mode !== 'forgot' && (
              <label className="block text-sm font-medium text-slate-700">
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  minLength={6}
                  required
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>
            )}

            {displayedError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {displayedError}
              </div>
            )}

            {okMsg && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-medium text-blue-800">
                {okMsg}
              </div>
            )}

            {showResend && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={resending}
                className="w-full rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
              >
                {resending ? 'Sending confirmation…' : 'Resend confirmation email'}
              </button>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {loading
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Sign up'
                  : mode === 'forgot'
                    ? 'Send reset link'
                    : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-600">
            {mode === 'signin' ? (
              <>
                New here?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setOkMsg('');
                    setMode('signup');
                  }}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Create an account
                </button>{' '}
                ·{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setOkMsg('');
                    setMode('forgot');
                  }}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setOkMsg('');
                    setMode('signin');
                  }}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
