import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import { clearAndroidWidgetsSnapshot } from '@/services/widgets/widgetSyncService';
import { isFirebaseConfigured } from '@/services/firebase/client';
import {
  initializeAuthSession,
  linkGoogleProvider,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  signUpWithEmail,
  subscribeToAuthState,
} from '@/services/firebase/authService';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  isFirebaseConfigured: boolean;
  isNewRegistration: boolean;
  clearNewRegistration: () => void;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<User | null>;
  loginWithEmail: (email: string, password: string) => Promise<User | null>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<User | null>;
  requestPasswordReset: (email: string) => Promise<void>;
  linkGoogle: () => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [isNewRegistration, setIsNewRegistration] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    let unsubscribe = () => {};

    // Ensure browserLocalPersistence + handle pending Google redirect sign-in BEFORE resolving session
    void (async () => {
      try {
        await initializeAuthSession();
      } catch (err) {
        if (active) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Could not restore previous session.'
          );
        }
      }
      if (!active) return;

      unsubscribe = subscribeToAuthState(
        (nextUser) => {
          if (!active) return;
          setUser(nextUser);
          setAuthLoading(false);
        },
        (err) => {
          if (!active) return;
          setAuthError(err.message);
          setUser(null);
          setAuthLoading(false);
        }
      );
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearNewRegistration = useCallback(() => setIsNewRegistration(false), []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithGoogle();
      return result.user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      return await signInWithEmail(email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setAuthError(null);
      try {
        const created = await signUpWithEmail(email, password, displayName);
        setIsNewRegistration(true);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Registration failed.';
        setAuthError(msg);
        throw err;
      }
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordReset(email);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Password reset failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const linkGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const updated = await linkGoogleProvider();
      setUser(updated);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not link Google account.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    setIsNewRegistration(false);
    await clearAndroidWidgetsSnapshot();
    await signOutAccount();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authLoading,
      isFirebaseConfigured,
      isNewRegistration,
      clearNewRegistration,
      authError,
      clearAuthError,
      loginWithGoogle,
      loginWithEmail,
      registerWithEmail,
      requestPasswordReset,
      linkGoogle,
      logout,
    }),
    [
      user,
      authLoading,
      isNewRegistration,
      clearNewRegistration,
      authError,
      clearAuthError,
      loginWithGoogle,
      loginWithEmail,
      registerWithEmail,
      requestPasswordReset,
      linkGoogle,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
