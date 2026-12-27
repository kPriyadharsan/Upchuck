import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function getAllowedOrigins(): string[] {
  const configured = process.env.ALLOWED_ORIGINS ?? process.env.FRONTEND_ORIGIN ?? '';
  const parsed = configured
    .split(',')
    .map(normalizeOrigin)
    .filter((entry) => entry.length > 0);

  if (parsed.length > 0) {
    return parsed;
  }

  const isProduction =
    process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

  return isProduction ? [] : DEFAULT_DEV_ORIGINS;
}

export function isCorsConfigured(): boolean {
  const configured = process.env.ALLOWED_ORIGINS ?? process.env.FRONTEND_ORIGIN ?? '';
  return configured.trim().length > 0;
}

export interface CorsResult {
  allowed: boolean;
  handledPreflight: boolean;
}

export function applyCors(req: VercelRequest, res: VercelResponse): CorsResult {
  const originHeader = req.headers.origin;
  const requestOrigin =
    typeof originHeader === 'string' && originHeader.trim().length > 0
      ? normalizeOrigin(originHeader)
      : undefined;

  const allowedOrigins = getAllowedOrigins();

  res.setHeader('Vary', 'Origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  let allowed = true;

  if (requestOrigin) {
    if (allowedOrigins.includes(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
      res.setHeader('Access-Control-Max-Age', '86400');
    } else {
      allowed = false;
    }
  }

  if (req.method === 'OPTIONS') {
    if (!allowed) {
      res.status(403).json({
        error: 'Origin is not permitted by CORS policy.',
        code: 'CORS_ORIGIN_DENIED',
      });
      return { allowed: false, handledPreflight: true };
    }
    res.status(204).end();
    return { allowed: true, handledPreflight: true };
  }

  return { allowed, handledPreflight: false };
}
