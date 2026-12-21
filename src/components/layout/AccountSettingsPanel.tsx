import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  LogOut,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useApp } from '@/app/AppContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export function AccountSettingsPanel() {
  const {
    user,
    authLoading,
    isFirebaseConfigured,
    authError,
    clearAuthError,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    requestPasswordReset,
    linkGoogle,
    logout,
  } = useAuth();

  const {
    storageLabel,
    syncStatus,
    pendingSyncCount,
    lastSyncedAt,
    syncError,
    syncNow,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    clearAuthError();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(email);
        setNotice('Password reset email sent. Check your inbox.');
      } else if (mode === 'signup') {
        await registerWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setNotice(null);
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

  const syncBadge = (() => {
    switch (syncStatus) {
      case 'synced':
        return { tone: 'olive' as const, label: 'Synced' };
      case 'syncing':
        return { tone: 'beige' as const, label: 'Syncing…' };
      case 'offline':
        return {
          tone: 'neutral' as const,
          label: pendingSyncCount > 0 ? `Offline · ${pendingSyncCount} pending` : 'Offline',
        };
      case 'error':
        return { tone: 'danger' as const, label: 'Sync error' };
      default:
        return { tone: 'neutral' as const, label: 'Local only' };
    }
  })();

  return (
    <div className="space-y-4">
      {/* Local Storage Status */}
      <div className="rounded-[14px] border border-border-subtle bg-bg-input p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs text-text-primary">
            <Database className="w-4 h-4 text-accent-beige" />
            {storageLabel}
          </span>
          <Badge tone="olive">Active</Badge>
        </div>
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle text-xs">
          <span className="flex items-center gap-2 text-text-secondary">
            {syncStatus === 'offline' ? (
              <WifiOff className="w-3.5 h-3.5 text-text-muted" />
            ) : syncStatus === 'local-only' ? (
              <CloudOff className="w-3.5 h-3.5 text-text-muted" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-accent-olive-soft" />
            )}
            Cloud Sync (Firestore)
          </span>
          <Badge tone={syncBadge.tone}>{syncBadge.label}</Badge>
        </div>
        {lastSyncedAt && (
          <p className="text-[11px] text-text-muted font-mono">
            Last synced: {new Date(lastSyncedAt).toLocaleTimeString()}
          </p>
        )}
        {syncError && (
          <p className="text-[11px] text-[#df968f] leading-relaxed">{syncError}</p>
        )}
      </div>

      {/* Firebase not configured — honest state (no fake auth!) */}
      {!isFirebaseConfigured ? (
        <div className="rounded-[16px] border border-accent-beige/25 bg-accent-beige/[0.05] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-text-primary flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-accent-beige" />
              Firebase Auth & Cloud Ready
            </p>
            <Badge tone="beige">Credentials Needed</Badge>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            RE:SET is running cleanly in offline-first IndexedDB mode. To enable Google Sign-In, Email/Password auth, and Cloud Firestore sync, add your public <code className="font-mono text-accent-beige">VITE_FIREBASE_*</code> variables to <code className="font-mono text-accent-beige">.env.local</code> (or Vercel project settings) and deploy <code className="font-mono text-accent-beige">firestore.rules</code>.
          </p>
          <p className="text-[11px] text-text-muted leading-relaxed">
            No fake authentication or simulated cloud sync is shown here. Your existing local data remains safely stored in IndexedDB (<code className="font-mono text-accent-beige">reset_db</code>).
          </p>
        </div>
      ) : authLoading ? (
        <div className="rounded-[14px] border border-border-subtle bg-bg-input p-5 text-center text-xs text-text-muted">
          Checking Firebase session…
        </div>
      ) : user ? (
        /* Signed-in State */
        <div className="rounded-[16px] border border-border-default bg-bg-input p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {user.displayName ?? 'RE:SET Member'}
              </p>
              <p className="text-xs text-text-secondary truncate">{user.email}</p>
            </div>
            <Badge tone="olive">
              <CheckCircle2 className="w-3 h-3" />
              Signed in
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncNow()}
            >
              <RefreshCw
                className={cn('w-3.5 h-3.5', syncStatus === 'syncing' && 'animate-spin')}
              />
              Sync now
            </Button>
            {!user.providerData.some((p) => p.providerId === 'google.com') && (
              <Button
                size="sm"
                variant="secondary"
                disabled={submitting}
                onClick={async () => {
                  clearAuthError();
                  setNotice(null);
                  setSubmitting(true);
                  try {
                    await linkGoogle();
                    setNotice('Google account linked successfully.');
                  } catch {
                    // surfaced via authError
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                Link Google
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => void logout()}>
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </Button>
          </div>
          {authError && (
            <p className="text-xs text-[#df968f] leading-relaxed">{authError}</p>
          )}
          {notice && (
            <p className="text-xs text-accent-olive-soft leading-relaxed">{notice}</p>
          )}
          <p className="text-[11px] text-text-muted leading-relaxed">
            Signing out keeps your local IndexedDB workspace intact on this device and pauses cloud syncing until you sign back in.
          </p>
        </div>
      ) : (
        /* Real Firebase Sign-In / Sign-Up Form */
        <div className="rounded-[16px] border border-border-default bg-bg-input p-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-text-primary">
              {mode === 'signin'
                ? 'Sign in to sync'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Reset password'}
            </p>
            <div className="flex gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setNotice(null);
                  setMode(mode === 'signup' ? 'signin' : 'signup');
                }}
                className="text-accent-beige hover:text-text-primary cursor-pointer"
              >
                {mode === 'signup' ? 'Have an account?' : 'Create account'}
              </button>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={submitting}
            onClick={() => void handleGoogle()}
          >
            Continue with Google
          </Button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-1 border-t border-border-subtle" />
            <span className="px-3 text-[10.5px] uppercase tracking-[0.12em] text-text-muted">
              or email
            </span>
            <div className="flex-1 border-t border-border-subtle" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display name"
                className="w-full rounded-[12px] bg-bg-card border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-[12px] bg-bg-card border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted"
            />
            {mode !== 'reset' && (
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                className="w-full rounded-[12px] bg-bg-card border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted"
              />
            )}

            {authError && (
              <p className="text-xs text-[#df968f] leading-relaxed">{authError}</p>
            )}
            {notice && (
              <p className="text-xs text-accent-olive-soft leading-relaxed">{notice}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {mode === 'signin' ? (
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setNotice(null);
                    setMode('reset');
                  }}
                  className="text-xs text-text-muted hover:text-text-primary cursor-pointer"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setNotice(null);
                    setMode('signin');
                  }}
                  className="text-xs text-text-muted hover:text-text-primary cursor-pointer"
                >
                  Back to sign in
                </button>
              )}
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {mode === 'signin'
                  ? 'Sign in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
