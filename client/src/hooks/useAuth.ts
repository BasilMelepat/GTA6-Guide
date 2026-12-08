import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../types';
import { ApiError } from '../lib/api';
import { authAvailable, clearSession, fetchMe, saveSession, signIn, signUp, storedToken, storedUser, type Credentials } from '../lib/auth';

export type AuthMode = 'signin' | 'signup';
export type AuthResult = { ok: true } | { ok: false; error: string };

/** `onLinked` receives the account's sync code after a successful sign in or sign up. */
export const useAuth = (onLinked: (profileId: string) => Promise<void> | void) => {
  const [user, setUser] = useState<AuthUser | null>(() => (storedToken() ? storedUser() : null));

  // Re-validate a stored session. Offline keeps the cached user; an expired token signs out.
  useEffect(() => {
    const token = storedToken();
    if (!authAvailable || !token) return;
    fetchMe(token).then(setUser, (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        setUser(null);
      }
    });
  }, []);

  const submit = useCallback(
    async (mode: AuthMode, creds: Credentials): Promise<AuthResult> => {
      try {
        const session = await (mode === 'signup' ? signUp(creds) : signIn(creds));
        saveSession(session.token, session.user);
        setUser(session.user);
        await onLinked(session.user.profileId);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Something went wrong. Try again.' };
      }
    },
    [onLinked],
  );

  // Progress stays on the device after sign out; only the session is dropped.
  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return { user, available: authAvailable, submit, signOut };
};

export type AuthApi = ReturnType<typeof useAuth>;
