import type { MenuCategory, MenuResponse } from '../types/menu';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export function getApiBaseUrl(): string {
  return RAW_BASE_URL.trim().replace(/\/+$/, '');
}

export class MenuApiError extends Error {
  public readonly status?: number;
  public readonly code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'MenuApiError';
    this.status = status;
    this.code = code;
  }
}

export async function fetchMenu(
  category: 'all' | MenuCategory = 'all',
  signal?: AbortSignal,
): Promise<MenuResponse> {
  const baseUrl = getApiBaseUrl();
  const query = category === 'all' ? '' : `?category=${encodeURIComponent(category)}`;
  const endpoint = `${baseUrl}/api/menu${query}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new MenuApiError(
      'Unable to reach the UPCHUCK menu service. Make sure the backend API is running and VITE_API_BASE_URL is configured.',
      undefined,
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    let message = `Menu request failed with status ${response.status}.`;
    let code = 'HTTP_ERROR';
    try {
      const payload = (await response.json()) as { error?: string; code?: string };
      if (payload.error) message = payload.error;
      if (payload.code) code = payload.code;
    } catch {
      // Keep default HTTP message if error body is non-JSON.
    }
    throw new MenuApiError(message, response.status, code);
  }

  const data = (await response.json()) as MenuResponse;
  if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) {
    throw new MenuApiError(
      'Received an unexpected menu payload from the API.',
      response.status,
      'INVALID_PAYLOAD',
    );
  }

  return data;
}

export async function checkApiHealth(signal?: AbortSignal): Promise<boolean> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    return response.ok;
  } catch {
    return false;
  }
}
