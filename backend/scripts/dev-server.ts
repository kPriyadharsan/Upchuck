/**
 * Local development runner ONLY.
 *
 * Production deploys api/health.ts and api/menu.ts directly as
 * Vercel Node.js serverless functions (no Express / long-running server in prod).
 */
import http from 'node:http';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import healthHandler from '../api/health.js';
import menuHandler from '../api/menu.js';

const PORT = Number(process.env.PORT ?? 3001);

function adaptResponse(res: http.ServerResponse): VercelResponse {
  const vercelRes = res as unknown as VercelResponse;
  vercelRes.status = (code: number) => {
    res.statusCode = code;
    return vercelRes;
  };
  vercelRes.json = (body: unknown) => {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(body));
    return vercelRes;
  };
  vercelRes.send = (body: unknown) => {
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
    return vercelRes;
  };
  return vercelRes;
}

function adaptRequest(
  req: http.IncomingMessage,
  url: URL,
): VercelRequest {
  const query: Record<string, string | string[]> = {};
  for (const [key, value] of url.searchParams.entries()) {
    const existing = query[key];
    if (existing === undefined) {
      query[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      query[key] = [existing, value];
    }
  }
  const vercelReq = req as unknown as VercelRequest;
  vercelReq.query = query;
  vercelReq.body = undefined;
  vercelReq.cookies = {};
  return vercelReq;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `localhost:${PORT}`}`);
  const vercelReq = adaptRequest(req, url);
  const vercelRes = adaptResponse(res);

  if (url.pathname === '/api/health') {
    healthHandler(vercelReq, vercelRes);
    return;
  }

  if (url.pathname === '/api/menu') {
    menuHandler(vercelReq, vercelRes);
    return;
  }

  vercelRes.status(404).json({
    error: `Route ${url.pathname} not found. Available: GET /api/health, GET /api/menu`,
    code: 'NOT_FOUND',
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[upchuck-api local] Serverless handlers listening at http://127.0.0.1:${PORT}`);
  console.log('  GET /api/health');
  console.log('  GET /api/menu');
});
