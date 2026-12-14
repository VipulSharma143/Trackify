import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../constants/config';
import { ApiError, type ApiResponse } from '../types/api.types';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string;
  baseUrl?: string;
};

export function resolveApiBaseUrl(override?: string | null): string {
  const clean = override?.trim().replace(/\/+$/, '');
  return clean && /^https?:\/\//i.test(clean) ? clean : API_BASE_URL;
}

/** Shared HTTP JSON helper. Returns the parsed JSON body for any HTTP status; throws ApiError on network/parse failures. */
export async function requestJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const rootUrl = resolveApiBaseUrl(options.baseUrl);
  const method = options.method ?? 'GET';

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(`${rootUrl}${path}`, {
      method,
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const text = await response.text();
    if (!text) {
      return { httpStatus: response.status, body: {} as T };
    }
    try {
      const parsed = JSON.parse(text) as T;
      return { httpStatus: response.status, body: parsed };
    } catch {
      throw new ApiError('invalid-response', response.status);
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new ApiError('timeout');
    }
    throw new ApiError('network');
  } finally {
    clearTimeout(timer);
  }
}

export function getJson<T>(
  path: string,
  options?: { token?: string; baseUrl?: string },
): Promise<ApiResponse<T>> {
  return requestJson<T>(path, { method: 'GET', ...options });
}

export function postJson<T>(
  path: string,
  body: unknown,
  options?: { token?: string; baseUrl?: string },
): Promise<ApiResponse<T>> {
  return requestJson<T>(path, { method: 'POST', body, ...options });
}

export function putJson<T>(
  path: string,
  body: unknown,
  options?: { token?: string; baseUrl?: string },
): Promise<ApiResponse<T>> {
  return requestJson<T>(path, { method: 'PUT', body, ...options });
}
