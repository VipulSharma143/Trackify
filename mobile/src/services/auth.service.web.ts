import type { AccountSyncConfig, AuthSession } from '../types/auth.types';
import {
  createRandomUrlToken,
  exchangeGoogleWithBackend,
  parseQueryParams,
  resolveGoogleClientId,
} from './authShared';

export * from './authShared';

export async function startGoogleSignIn(
  config: AccountSyncConfig,
): Promise<AuthSession> {
  const clientId = await resolveGoogleClientId(config);

  if (typeof window === 'undefined') {
    throw new Error('Browser sign-in requires a browser window.');
  }

  const state = createRandomUrlToken(24);
  const redirectUri = window.location.origin;
  const authParams = [
    `client_id=${encodeURIComponent(clientId)}`,
    `redirect_uri=${encodeURIComponent(redirectUri)}`,
    'response_type=token',
    `scope=${encodeURIComponent('openid email profile')}`,
    `state=${encodeURIComponent(state)}`,
    'prompt=select_account',
  ].join('&');

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams}`;
  const popup = window.open(
    authUrl,
    'avora_google_oauth',
    'width=480,height=640,menubar=no,toolbar=no',
  );
  if (!popup) {
    throw new Error(
      'Popup was blocked. Please allow popups for Google sign-in.',
    );
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const timer = setInterval(() => {
      try {
        if (popup.closed) {
          clearInterval(timer);
          reject(new Error('Google sign-in window was closed.'));
          return;
        }
        const hash = popup.location.hash;
        if (hash && hash.includes('access_token=')) {
          const params = parseQueryParams(hash);
          clearInterval(timer);
          popup.close();
          if (params.state !== state || !params.access_token) {
            reject(new Error('Invalid Google sign-in state received.'));
            return;
          }
          resolve(params.access_token);
        }
      } catch {
        // Ignore cross-origin checks while Google page is active.
      }
    }, 350);

    setTimeout(() => {
      clearInterval(timer);
      if (!popup.closed) popup.close();
      reject(new Error('Google sign-in timed out.'));
    }, 120_000);
  });

  return exchangeGoogleWithBackend(
    { accessToken, clientId },
    config.apiBaseUrlOverride,
  );
}
