import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthScreen() {
  const {
    isFirebaseConfigured,
    authError,
    clearAuthError,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    requestPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setValidationError(null);
    setResetSent(false);
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setResetSent(false);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError('Enter a valid email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setValidationError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setValidationError('Tell us what name you would like RE:SET to use.');
        return;
      }
      if (password !== confirmPassword) {
        setValidationError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(trimmedEmail);
        setResetSent(true);
      } else if (mode === 'signup') {
        await registerWithEmail(trimmedEmail, password, displayName.trim());
      } else {
        await loginWithEmail(trimmedEmail, password);
      }
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setValidationError(null);
    setResetSent(false);
    clearAuthError();
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const displayedError = validationError ?? authError;

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px] space-y-7 animate-fade-in">
        {/* Branding & Calm Welcome */}
        <div className="text-center space-y-3">
          <div className="relative h-14 w-14 mx-auto rounded-full border border-accent-beige/25 bg-bg-card flex items-center justify-center">
            <span className="absolute inset-[4px] rounded-full border-t border-r border-accent-olive/80 rotate-12" />
            <span className="font-editorial text-[26px] text-accent-beige leading-none">
              R
            </span>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-text-muted">
              RE:SET
            </p>
            <h1 className="font-editorial text-[38px] leading-[1.08] text-text-primary mt-1.5 font-normal">
              Return to what matters.
            </h1>
            <p className="text-[13px] text-text-secondary mt-2 max-w-xs mx-auto leading-relaxed">
              Your private sanctuary for daily rituals, habits, wellness, and deliberate growth.
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="card-surface p-6 sm:p-7 space-y-5 border-border-default">
          {!isFirebaseConfigured ? (
            <div className="space-y-3 text-center py-2">
              <div className="h-10 w-10 rounded-full bg-accent-beige/10 border border-accent-beige/25 text-accent-beige flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-editorial text-2xl text-text-primary">
                Firebase Configuration Needed
              </h2>
              <p className="text-xs text-text-secondary leading-relaxed">
                Authentication is mandatory in RE:SET. Add your public{' '}
                <code className="font-mono text-accent-beige">VITE_FIREBASE_*</code>{' '}
                environment variables to <code className="font-mono text-accent-beige">.env.local</code>{' '}
                or Vercel Project Settings and restart the server.
              </p>
            </div>
          ) : (
            <>
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-full border border-border-subtle bg-bg-input p-1">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={cn(
                    'py-2 rounded-full text-xs font-medium transition-colors cursor-pointer',
                    mode === 'signin'
                      ? 'bg-bg-elevated text-text-primary border border-border-default'
                      : 'text-text-secondary border border-transparent hover:text-text-primary'
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={cn(
                    'py-2 rounded-full text-xs font-medium transition-colors cursor-pointer',
                    mode === 'signup'
                      ? 'bg-bg-elevated text-text-primary border border-border-default'
                      : 'text-text-secondary border border-transparent hover:text-text-primary'
                  )}
                >
                  Create account
                </button>
              </div>

              {mode !== 'reset' && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full h-11"
                    disabled={submitting}
                    onClick={() => void handleGoogle()}
                  >
                    <svg
                      className="w-4 h-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#D6CBB9"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                      />
                    </svg>
                    Continue with Google
                  </Button>

                  <div className="relative flex items-center">
                    <div className="flex-1 border-t border-border-subtle" />
                    <span className="px-3 text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                      or email
                    </span>
                    <div className="flex-1 border-t border-border-subtle" />
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-text-muted">
                      Your name
                    </span>
                    <div className="relative mt-1.5">
                      <UserRound className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        autoComplete="name"
                        placeholder="e.g. Alex"
                        className="w-full rounded-[13px] bg-bg-input border border-border-default pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
                      />
                    </div>
                  </label>
                )}

                <label className="block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-text-muted">
                    Email
                  </span>
                  <div className="relative mt-1.5">
                    <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="w-full rounded-[13px] bg-bg-input border border-border-default pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
                    />
                  </div>
                </label>

                {mode !== 'reset' && (
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-text-muted">
                      Password
                    </span>
                    <div className="relative mt-1.5">
                      <Lock className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={
                          mode === 'signup' ? 'new-password' : 'current-password'
                        }
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-[13px] bg-bg-input border border-border-default pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
                      />
                    </div>
                  </label>
                )}

                {mode === 'signup' && (
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-text-muted">
                      Confirm password
                    </span>
                    <div className="relative mt-1.5">
                      <Lock className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        className="w-full rounded-[13px] bg-bg-input border border-border-default pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
                      />
                    </div>
                  </label>
                )}

                {displayedError && (
                  <div
                    role="alert"
                    className="rounded-[12px] border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-[#ebb2ac] leading-relaxed"
                  >
                    {displayedError}
                  </div>
                )}

                {resetSent && (
                  <div className="flex items-start gap-2 rounded-[12px] border border-accent-olive/35 bg-accent-olive/10 px-3.5 py-2.5 text-xs text-[#dce5d1] leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Password reset link sent to <strong>{email}</strong>. Check your inbox and spam folder.
                    </span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full h-11"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Please wait…'
                    : mode === 'signin'
                      ? 'Sign in with Email'
                      : mode === 'signup'
                        ? 'Create Account'
                        : 'Send reset link'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </Button>
              </form>

              <div className="flex items-center justify-center pt-1">
                {mode === 'signin' ? (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs text-text-muted hover:text-accent-beige transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-xs text-text-muted hover:text-accent-beige transition-colors cursor-pointer"
                  >
                    Back to sign in
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <p className="text-center text-[11px] text-text-muted leading-relaxed">
          Your session stays signed in on this device until you explicitly log out.
        </p>
      </div>
    </div>
  );
}
