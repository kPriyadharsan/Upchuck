import assert from 'node:assert/strict';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import healthHandler from '../api/health.js';
import menuHandler from '../api/menu.js';
import type {
  ApiErrorResponse,
  HealthResponse,
  MenuResponse,
} from '../api/_types/menu.js';

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  ended: boolean;
}

function invoke(
  handler: (req: VercelRequest, res: VercelResponse) => void,
  options: {
    method?: string;
    headers?: Record<string, string>;
    query?: Record<string, string | string[]>;
  } = {},
): MockResponse {
  const mock: MockResponse = {
    statusCode: 200,
    headers: {},
    body: undefined,
    ended: false,
  };

  const req = {
    method: options.method ?? 'GET',
    headers: options.headers ?? {},
    query: options.query ?? {},
    cookies: {},
    body: undefined,
  } as unknown as VercelRequest;

  const res = {
    setHeader(name: string, value: string | string[]) {
      mock.headers[name.toLowerCase()] = Array.isArray(value)
        ? value.join(', ')
        : String(value);
      return res;
    },
    getHeader(name: string) {
      return mock.headers[name.toLowerCase()];
    },
    status(code: number) {
      mock.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      mock.body = payload;
      mock.ended = true;
      return res;
    },
    end() {
      mock.ended = true;
      return res;
    },
  } as unknown as VercelResponse;

  handler(req, res);
  return mock;
}

// Configure explicit CORS allowlist for deterministic tests
process.env.ALLOWED_ORIGINS = 'https://upchuck-demo.vercel.app,http://localhost:5173';
process.env.VERCEL_ENV = 'production';

// 1. GET /api/health
{
  const res = invoke(healthHandler, {
    headers: { origin: 'https://upchuck-demo.vercel.app' },
  });
  assert.equal(res.statusCode, 200);
  const body = res.body as HealthResponse;
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'upchuck-api');
  assert.equal(body.corsConfigured, true);
  assert.equal(
    res.headers['access-control-allow-origin'],
    'https://upchuck-demo.vercel.app',
  );
  console.log('PASS: GET /api/health with allowed origin');
}

// 2. GET /api/health rejects disallowed origin
{
  const res = invoke(healthHandler, {
    headers: { origin: 'https://evil.example.com' },
  });
  assert.equal(res.statusCode, 403);
  const body = res.body as ApiErrorResponse;
  assert.equal(body.code, 'CORS_ORIGIN_DENIED');
  assert.equal(res.headers['access-control-allow-origin'], undefined);
  console.log('PASS: GET /api/health blocks disallowed origin');
}

// 3. OPTIONS /api/menu preflight allowed & denied
{
  const ok = invoke(menuHandler, {
    method: 'OPTIONS',
    headers: { origin: 'http://localhost:5173' },
  });
  assert.equal(ok.statusCode, 204);
  assert.equal(ok.headers['access-control-allow-origin'], 'http://localhost:5173');

  const blocked = invoke(menuHandler, {
    method: 'OPTIONS',
    headers: { origin: 'https://unauthorized.example.com' },
  });
  assert.equal(blocked.statusCode, 403);
  console.log('PASS: OPTIONS preflight CORS checks');
}

// 4. GET /api/menu returns all 6 required items
{
  const res = invoke(menuHandler);
  assert.equal(res.statusCode, 200);
  const body = res.body as MenuResponse;
  assert.equal(body.total, 6);
  assert.equal(body.items.length, 6);
  assert.equal(body.activeCategory, 'all');
  const names = body.items.map((item) => item.name);
  assert.ok(names.includes('Classic Smash Burger'));
  assert.ok(names.includes('Double Cheese Burger'));
  assert.ok(names.includes('Monster Stack Burger'));
  assert.ok(names.includes('Crispy Chicken Burger'));
  assert.ok(names.includes('Loaded Fries'));
  assert.ok(names.includes('Signature Sides'));
  console.log('PASS: GET /api/menu returns all 6 typed items');
}

// 5. GET /api/menu?category=burgers filters accurately
{
  const res = invoke(menuHandler, { query: { category: 'burgers' } });
  assert.equal(res.statusCode, 200);
  const body = res.body as MenuResponse;
  assert.equal(body.activeCategory, 'burgers');
  assert.equal(body.total, 4);
  assert.ok(body.items.every((item) => item.category === 'burgers'));
  console.log('PASS: GET /api/menu?category=burgers filtering');
}

// 6. GET /api/menu?category=invalid returns 400
{
  const res = invoke(menuHandler, { query: { category: 'sushi' } });
  assert.equal(res.statusCode, 400);
  assert.equal((res.body as ApiErrorResponse).code, 'INVALID_CATEGORY');
  console.log('PASS: GET /api/menu invalid category returns 400');
}

// 7. POST /api/menu returns 405
{
  const res = invoke(menuHandler, { method: 'POST' });
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET, OPTIONS');
  console.log('PASS: Non-GET method returns 405');
}

console.log('\nAll UPCHUCK backend API verification checks passed.');
