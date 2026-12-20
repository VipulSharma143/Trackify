import { Linking } from 'react-native';
import type { AccountSyncConfig, AuthSession } from '../types/auth.types';
import {
  createRandomUrlToken,
  exchangeGoogleWithBackend,
  parseQueryParams,
} from './authShared';
import { resolveAuthConfiguration } from './firebaseAuth';
import { sha256Base64UrlSync } from './security.service';

export * from './authShared';

const ANDROID_OAUTH_REDIRECT_URI = 'com.avora.app:/oauth2redirect';

export async function startGoogleSignIn(
  config: AccountSyncConfig,
): Promise<AuthSession> {
  const resolved = await resolveAuthConfiguration(config);
  const clientId = resolved.googleClientId;
  if (!clientId) {
    throw new Error(
      'Google sign-in on Android requires GoogleAuth__ClientIds__0 (Web or Android OAuth Client ID from Firebase Console) in .env.',
    );
  }

  const state = createRandomUrlToken(24);
  const codeVerifier = createRandomUrlToken(64);
  const codeChallenge = sha256Base64UrlSync(codeVerifier);

  const authParams = [
    `client_id=${encodeURIComponent(clientId)}`,
    `redirect_uri=${encodeURIComponent(ANDROID_OAUTH_REDIRECT_URI)}`,
    'response_type=code',
    `scope=${encodeURIComponent('openid email profile')}`,
    `state=${encodeURIComponent(state)}`,
    `code_challenge=${encodeURIComponent(codeChallenge)}`,
    'code_challenge_method=S256',
    'prompt=select_account',
  ].join('&');

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams}`;

  const callbackUrl = await new Promise<string>((resolve, reject) => {
    let settled = false;
    let sub: { remove: () => void } | null = null;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      sub?.remove();
      reject(new Error('Google sign-in timed out. Please try again.'));
    }, 120_000);

    sub = Linking.addEventListener('url', event => {
      if (settled || !event?.url?.startsWith(ANDROID_OAUTH_REDIRECT_URI)) {
        return;
      }
      settled = true;
      clearTimeout(timeout);
      sub?.remove();
      resolve(event.url);
    });

    Linking.openURL(authUrl).catch(err => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      sub?.remove();
      reject(
        err instanceof Error
          ? err
          : new Error('Unable to open browser for Google sign-in.'),
      );
    });
  });

  const queryStart = callbackUrl.indexOf('?');
  const params =
    queryStart >= 0 ? parseQueryParams(callbackUrl.slice(queryStart)) : {};

  if (params.error) {
    throw new Error(`Google sign-in failed: ${params.error}`);
  }
  if (!params.code || params.state !== state) {
    throw new Error('Google sign-in response could not be verified.');
  }

  return exchangeGoogleWithBackend(
    {
      authorizationCode: params.code,
      redirectUri: ANDROID_OAUTH_REDIRECT_URI,
      codeVerifier,
      clientId,
    },
    config.apiBaseUrlOverride,
  );
}
