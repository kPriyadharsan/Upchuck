import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, isCorsConfigured } from './_lib/cors.js';
import type { ApiErrorResponse, HealthResponse } from './_types/menu.js';

export default function handler(
  req: VercelRequest,
  res: VercelResponse,
): void {
  const { allowed, handledPreflight } = applyCors(req, res);
  if (handledPreflight) return;

  if (!allowed) {
    const err: ApiErrorResponse = {
      error: 'Origin is not permitted by CORS policy.',
      code: 'CORS_ORIGIN_DENIED',
    };
    res.status(403).json(err);
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    const err: ApiErrorResponse = {
      error: `Method ${req.method ?? 'UNKNOWN'} not allowed. Use GET.`,
      code: 'METHOD_NOT_ALLOWED',
    };
    res.status(405).json(err);
    return;
  }

  const payload: HealthResponse = {
    status: 'ok',
    service: 'upchuck-api',
    version: '1.0.0',
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development',
    timestamp: new Date().toISOString(),
    corsConfigured: isCorsConfigured(),
  };

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(payload);
}
