import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  DEFAULT_ACCOUNT_CONFIG,
  fetchCurrentGoogleProfile,
  loadAccountConfig,
  loadStoredAuthSession,
  saveAccountConfig,
  signOutSession,
  startGoogleSignIn,
} from '../services/auth.service';
import {
  getCloudSyncStatus,
  syncSingleUserWorkspace,
} from '../services/sync.service';
import type {
  AccountSyncConfig,
  AuthSession,
  CloudSyncStatus,
} from '../types/auth.types';
import { useFinance } from './FinanceContext';
import { useLife } from './LifeContext';

export type AuthContextValue = {
  isAuthReady: boolean;
  session: AuthSession | null;
  accountConfig: AccountSyncConfig;
  syncStatus: CloudSyncStatus | null;
  isSigningIn: boolean;
  isSyncing: boolean;
  authError: string | null;
  updateAccountConfig: (next: AccountSyncConfig) => Promise<void>;
  signInWithGoogle: () => Promise<AuthSession>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<number>;
  refreshSyncStatus: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { reloadDatabase } = useFinance();
  const { refreshLifeData } = useLife();

  const [isAuthReady, setIsAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [accountConfig, setAccountConfig] = useState<AccountSyncConfig>(
    DEFAULT_ACCOUNT_CONFIG,
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadStoredAuthSession(), loadAccountConfig()])
      .then(async ([storedSession, storedConfig]) => {
        if (!active) return;
        setAccountConfig(storedConfig);
        setSession(storedSession);
        setIsAuthReady(true);

        if (storedSession) {
          try {
            const [profile, status] = await Promise.all([
              fetchCurrentGoogleProfile(
                storedSession,
                storedConfig.apiBaseUrlOverride,
              ),
              getCloudSyncStatus(
                storedSession,
                storedConfig.apiBaseUrlOverride,
              ),
            ]);
            if (!active) return;
            setSession(prev => (prev ? { ...prev, user: profile } : prev));
            setSyncStatus(status);
          } catch {
            // Keep cached profile offline cleanly when server is unreachable.
          }
        }
      })
      .catch(() => {
        if (active) setIsAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshSyncStatus = useCallback(async () => {
    if (!session) {
      setSyncStatus(null);
      return;
    }
    const status = await getCloudSyncStatus(
      session,
      accountConfig.apiBaseUrlOverride,
    );
    setSyncStatus(status);
  }, [accountConfig.apiBaseUrlOverride, session]);

  const updateAccountConfig = useCallback(async (next: AccountSyncConfig) => {
    const saved = await saveAccountConfig(next);
    setAccountConfig(saved);
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthSession> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const nextSession = await startGoogleSignIn(accountConfig);
      setSession(nextSession);
      try {
        const snapshot = await syncSingleUserWorkspace(
          nextSession,
          accountConfig.apiBaseUrlOverride,
        );
        await reloadDatabase();
        await refreshLifeData();
        setSyncStatus({
          userId: nextSession.user.id,
          email: nextSession.user.email,
          hasCloudSnapshot: snapshot.hasCloudSnapshot,
          lastSyncedAtUtc: snapshot.lastSyncedAtUtc,
          recordCount: snapshot.recordCount,
        });
      } catch {
        // Login stays active even if initial background sync hits network latency.
      }
      return nextSession;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to sign in with Google right now.';
      setAuthError(message);
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  }, [accountConfig, refreshLifeData, reloadDatabase]);

  const signOut = useCallback(async () => {
    await signOutSession(session, accountConfig.apiBaseUrlOverride);
    setSession(null);
    setSyncStatus(null);
    setAuthError(null);
  }, [accountConfig.apiBaseUrlOverride, session]);

  const syncNow = useCallback(async (): Promise<number> => {
    if (!session) {
      throw new Error('Sign in with Google first to back up your workspace.');
    }
    setIsSyncing(true);
    setAuthError(null);
    try {
      const snapshot = await syncSingleUserWorkspace(
        session,
        accountConfig.apiBaseUrlOverride,
      );
      await reloadDatabase();
      await refreshLifeData();
      setSyncStatus({
        userId: session.user.id,
        email: session.user.email,
        hasCloudSnapshot: snapshot.hasCloudSnapshot,
        lastSyncedAtUtc: snapshot.lastSyncedAtUtc,
        recordCount: snapshot.recordCount,
      });
      return snapshot.recordCount;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not reach server to sync records.';
      setAuthError(message);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  }, [
    accountConfig.apiBaseUrlOverride,
    refreshLifeData,
    reloadDatabase,
    session,
  ]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthReady,
      session,
      accountConfig,
      syncStatus,
      isSigningIn,
      isSyncing,
      authError,
      updateAccountConfig,
      signInWithGoogle,
      signOut,
      syncNow,
      refreshSyncStatus,
    }),
    [
      accountConfig,
      authError,
      isAuthReady,
      isSigningIn,
      isSyncing,
      refreshSyncStatus,
      session,
      signInWithGoogle,
      signOut,
      syncNow,
      syncStatus,
      updateAccountConfig,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
