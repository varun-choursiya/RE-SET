import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { isNativeAndroid } from '@/services/native/bridge';
import {
  ensureAuthPersistence,
  getFirebaseAuth,
} from '@/services/firebase/client';

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Sign in instead.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Sign in with your original method, then link Google from Settings → Account.';
    case 'auth/credential-already-in-use':
      return 'This Google account is already linked to another RE:SET user.';
    case 'auth/provider-already-linked':
      return 'Google sign-in is already linked to this account.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in your Firebase Console settings.';
    case 'auth/user-token-expired':
    case 'auth/id-token-revoked':
    case 'auth/invalid-user-token':
      return 'Your session was revoked or invalidated. Please sign in again.';
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication could not be completed.';
  }
}

export async function initializeAuthSession(): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  await ensureAuthPersistence(auth);
  // Skip web redirect handler inside native Android WebView
  if (isNativeAndroid()) {
    return auth.currentUser;
  }
  try {
    const redirectResult = await getRedirectResult(auth);
    return redirectResult?.user ?? auth.currentUser;
  } catch (error) {
    throw new Error(mapAuthErrorMessage(error));
  }
}

export function subscribeToAuthState(
  callback: (user: User | null) => void,
  onError?: (err: Error) => void
): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(
    auth,
    (user) => callback(user),
    (err) => {
      if (onError) onError(new Error(mapAuthErrorMessage(err)));
    }
  );
}

export async function signInWithGoogle(): Promise<{
  user: User | null;
  redirected: boolean;
}> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await ensureAuthPersistence(auth);

  // Use native Android Google Sign-In (Credential Manager) to avoid WebView popup/redirect white screens
  if (isNativeAndroid()) {
    try {
      const nativeResult = await FirebaseAuthentication.signInWithGoogle();
      const idToken = nativeResult.credential?.idToken;
      if (!idToken) {
        throw new Error(
          'Google Sign-In did not return an ID token. Verify your Android SHA-1 fingerprint is added in Firebase Console and re-download google-services.json.'
        );
      }
      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);
      return { user: userCred.user, redirected: false };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (/cancel/i.test(msg)) {
        throw new Error('Google sign-in was cancelled before completing.');
      }
      if (/10|DEVELOPER_ERROR|no credential/i.test(msg)) {
        throw new Error(
          'Android Google Sign-In configuration incomplete (SHA-1 missing). Add your debug SHA-1 fingerprint to Firebase Console (re-set-1207 → com.reset.lifeos) and replace android/app/google-services.json.'
        );
      }
      throw new Error(mapAuthErrorMessage(error));
    }
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return { user: result.user, redirected: false };
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return { user: null, redirected: true };
    }
    throw new Error(mapAuthErrorMessage(error));
  }
}

export async function linkGoogleProvider(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth || !auth.currentUser) {
    throw new Error('Sign in with your email account first before linking Google.');
  }
  if (isNativeAndroid()) {
    try {
      const nativeResult = await FirebaseAuthentication.signInWithGoogle();
      const idToken = nativeResult.credential?.idToken;
      if (!idToken) {
        throw new Error('Google Sign-In did not return an ID token.');
      }
      const credential = GoogleAuthProvider.credential(idToken);
      const result = await linkWithCredential(auth.currentUser, credential);
      return result.user;
    } catch (error) {
      throw new Error(mapAuthErrorMessage(error));
    }
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await linkWithPopup(auth.currentUser, provider);
    return result.user;
  } catch (error) {
    throw new Error(mapAuthErrorMessage(error));
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await ensureAuthPersistence(auth);
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return result.user;
  } catch (error) {
    throw new Error(mapAuthErrorMessage(error));
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await ensureAuthPersistence(auth);
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName?.trim()) {
      await updateProfile(result.user, { displayName: displayName.trim() });
    }
    return result.user;
  } catch (error) {
    throw new Error(mapAuthErrorMessage(error));
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    throw new Error(mapAuthErrorMessage(error));
  }
}

export async function signOutAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  if (isNativeAndroid()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch {
      // Ignore native sign-out errors if session was already cleared
    }
  }
  if (!auth) return;
  await signOut(auth);
}
