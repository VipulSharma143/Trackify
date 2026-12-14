import { GOOGLE_OAUTH_CLIENT_ID } from '../constants/config';
import { storageDriver } from '../storage/storageDriver';
import { ApiError } from '../types/api.types';
import type {
  AccountSyncConfig,
  AuthSession,
  GoogleUserProfile,
} from '../types/auth.types';
import { getJson, postJson } from './api';

const AUTH_SESSION_KEY = 'trackify.auth.session.v1';
const ACCOUNT_CONFIG_KEY = 'trackify.auth.config.v1';

export const DEFAULT_ACCOUNT_CONFIG: AccountSyncConfig = {
  apiBaseUrlOverride: '',
  googleClientId: GOOGLE_OAUTH_CLIENT_ID,
};

export async function loadStoredAuthSession(): Promise<AuthSession | null> {
  const raw = await storageDriver.getItem(AUTH_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.accessToken || !parsed?.user?.email) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveAuthSession(
  session: AuthSession | null,
): Promise<void> {
  if (!session) {
    await storageDriver.removeItem(AUTH_SESSION_KEY);
    return;
  }
  await storageDriver.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export async function loadAccountConfig(): Promise<AccountSyncConfig> {
  const raw = await storageDriver.getItem(ACCOUNT_CONFIG_KEY);
  if (!raw) return DEFAULT_ACCOUNT_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<AccountSyncConfig>;
    return {
      apiBaseUrlOverride:
        typeof parsed.apiBaseUrlOverride === 'string'
          ? parsed.apiBaseUrlOverride.trim()
          : '',
      googleClientId:
        typeof parsed.googleClientId === 'string'
          ? parsed.googleClientId.trim()
          : '',
    };
  } catch {
    return DEFAULT_ACCOUNT_CONFIG;
  }
}

export async function saveAccountConfig(
  config: AccountSyncConfig,
): Promise<AccountSyncConfig> {
  const clean: AccountSyncConfig = {
    apiBaseUrlOverride: config.apiBaseUrlOverride.trim().replace(/\/+$/, ''),
    googleClientId: config.googleClientId.trim(),
  };
  await storageDriver.setItem(ACCOUNT_CONFIG_KEY, JSON.stringify(clean));
  return clean;
}

export async function resolveGoogleClientId(
  config: AccountSyncConfig,
): Promise<string> {
  const localId = config.googleClientId.trim();
  if (localId) {
    return localId;
  }

  try {
    const { httpStatus, body } = await getJson<{
      enabled?: boolean;
      clientId?: string;
    }>('/api/auth/config', { baseUrl: config.apiBaseUrlOverride });
    if (httpStatus === 200 && body?.enabled && body.clientId?.trim()) {
      return body.clientId.trim();
    }
  } catch {
    // Backend may be offline or unconfigured; fall through to friendly message.
  }

  throw new Error(
    'Google sign-in is not configured yet. Add GoogleAuth__ClientIds__0 to .env and restart the backend.',
  );
}

export async function exchangeGoogleWithBackend(
  payload: {
    idToken?: string;
    accessToken?: string;
    authorizationCode?: string;
    redirectUri?: string;
    codeVerifier?: string;
    clientId?: string;
  },
  baseUrl?: string,
): Promise<AuthSession> {
  const { httpStatus, body } = await postJson<AuthSession>(
    '/api/auth/google',
    payload,
    { baseUrl },
  );
  if (httpStatus !== 200 || !body?.accessToken || !body?.user?.email) {
    throw new ApiError('http', httpStatus);
  }
  await saveAuthSession(body);
  return body;
}

export async function fetchCurrentGoogleProfile(
  session: AuthSession,
  baseUrl?: string,
): Promise<GoogleUserProfile> {
  const { httpStatus, body } = await getJson<GoogleUserProfile>(
    '/api/auth/me',
    { token: session.accessToken, baseUrl },
  );
  if (httpStatus !== 200 || !body?.email) {
    throw new ApiError('http', httpStatus);
  }
  await saveAuthSession({ ...session, user: body });
  return body;
}

export async function signOutSession(
  session: AuthSession | null,
  baseUrl?: string,
): Promise<void> {
  if (session?.accessToken) {
    try {
      await postJson(
        '/api/auth/logout',
        {},
        {
          token: session.accessToken,
          baseUrl,
        },
      );
    } catch {
      // Clear local session even if backend is currently offline.
    }
  }
  await saveAuthSession(null);
}

export function createRandomUrlToken(length = 48): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function parseQueryParams(rawSegment: string): Record<string, string> {
  const result: Record<string, string> = {};
  const trimmed = rawSegment.replace(/^[?#]/, '');
  if (!trimmed) return result;
  for (const part of trimmed.split('&')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = decodeURIComponent(part.slice(0, eq));
    const val = decodeURIComponent(part.slice(eq + 1).replace(/\+/g, ' '));
    result[key] = val;
  }
  return result;
}
