import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signOut, type Auth } from 'firebase/auth';
import { FIREBASE_WEB_CONFIG } from '../constants/config';
import type {
  AccountSyncConfig,
  AuthConfigResponse,
  FirebasePublicConfig,
} from '../types/auth.types';
import { getJson } from './api';

export type ResolvedAuthConfig = {
  googleClientId: string;
  firebase: FirebasePublicConfig | null;
};

function normalizeFirebaseConfig(
  raw?: Partial<FirebasePublicConfig> | null,
): FirebasePublicConfig | null {
  const apiKey = raw?.apiKey?.trim() ?? '';
  const authDomain = raw?.authDomain?.trim() ?? '';
  const projectId = raw?.projectId?.trim() ?? '';
  const appId = raw?.appId?.trim() ?? '';
  const enabled = Boolean(apiKey && authDomain && projectId && appId);

  if (!enabled) {
    return null;
  }

  return {
    enabled: true,
    apiKey,
    authDomain,
    projectId,
    appId,
  };
}

export async function resolveAuthConfiguration(
  config: AccountSyncConfig,
): Promise<ResolvedAuthConfig> {
  const localGoogleId = config.googleClientId.trim();
  const localFirebase = normalizeFirebaseConfig(FIREBASE_WEB_CONFIG);

  if (localGoogleId && localFirebase) {
    return { googleClientId: localGoogleId, firebase: localFirebase };
  }

  try {
    const { httpStatus, body } = await getJson<AuthConfigResponse>(
      '/api/auth/config',
      { baseUrl: config.apiBaseUrlOverride },
    );

    if (httpStatus === 200 && body) {
      const serverGoogleId = body.clientId?.trim() ?? '';
      const serverFirebase = normalizeFirebaseConfig(body.firebase);
      return {
        googleClientId: localGoogleId || serverGoogleId,
        firebase: localFirebase || serverFirebase,
      };
    }
  } catch {
    // Backend may be offline or unconfigured; fall back to local defaults.
  }

  return {
    googleClientId: localGoogleId,
    firebase: localFirebase,
  };
}

export function getFirebaseAuthInstance(
  firebaseConfig: FirebasePublicConfig,
): Auth {
  const apps = getApps();
  const app: FirebaseApp =
    apps.length > 0
      ? apps[0]
      : initializeApp({
          apiKey: firebaseConfig.apiKey,
          authDomain: firebaseConfig.authDomain,
          projectId: firebaseConfig.projectId,
          appId: firebaseConfig.appId,
        });
  return getAuth(app);
}

export async function signOutFirebaseIfInitialized(): Promise<void> {
  const apps = getApps();
  if (apps.length === 0) {
    return;
  }
  try {
    await signOut(getAuth(apps[0]));
  } catch {
    // Ignore Firebase sign-out errors so local session still clears.
  }
}
