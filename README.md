# UPCHUCK — Monster Smash Burgers

Two independent Vercel-ready applications living in one repository:

- **`/frontend`** — React 19 + Vite + TypeScript + Tailwind CSS v4 + GSAP ScrollTrigger interactive brand experience.
- **`/backend`** — Node.js + TypeScript Vercel serverless API functions (`GET /api/health`, `GET /api/menu`) with strict origin-based CORS.

## Repository Structure

```text
/frontend
  public/images/          # Official UPCHUCK mascot logo, hero slices & caps, walnut board, food photography (WebP)
  src/components/         # Navbar, BurgerJourney (Hero + scroll-driven 8-layer split & plating), Menu, Story, Showcase, Drawer, Footer
  src/data/               # Pixel-exact hero 8-slice rig (heroSlices.ts) & configurable brand copy/placeholders (siteConfig.ts)
  src/services/menuApi.ts # Dedicated API client configured via VITE_API_BASE_URL
  src/hooks/              # Magnetic micro-interaction & prefers-reduced-motion hooks
  vercel.json             # Independent Vite Vercel deployment config
  .env.example

/backend
  api/health.ts           # GET /api/health serverless handler
  api/menu.ts             # GET /api/menu serverless handler (supports ?category=burgers|fries|sides)
  api/_data/menu.ts       # Typed, maintainable menu catalog
  api/_lib/cors.ts        # Origin-restricted CORS middleware
  api/_types/menu.ts      # Shared API response interfaces
  scripts/verify-api.ts   # Automated handler & CORS test suite
  scripts/dev-server.ts   # Local-dev-only runner for testing handlers over HTTP (not used in prod)
  vercel.json             # Independent Vercel serverless deployment config
  .env.example
```

## Local Development

### 1. Start the Backend API (port 3001)

```bash
cd backend
npm install
cp .env.example .env
npm run test
npm run dev
```

Endpoints:
- `GET http://127.0.0.1:3001/api/health`
- `GET http://127.0.0.1:3001/api/menu`
- `GET http://127.0.0.1:3001/api/menu?category=burgers`

### 2. Start the Frontend (port 5173)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Ensure `frontend/.env` includes:

```env
VITE_API_BASE_URL=http://localhost:3001
```

## Independent Vercel Deployment

Create **two separate Vercel projects** linked to the same Git repository.

### Project 1 — Backend API (`upchuck-api`)

1. Import the repository in Vercel.
2. Set **Root Directory** to `backend`.
3. Framework Preset: **Other** (Vercel auto-detects Node.js serverless functions inside `backend/api`).
4. Add environment variable:
   - `ALLOWED_ORIGINS` = `https://<your-frontend-domain>.vercel.app` (comma-separated if multiple origins, no trailing slash).
5. Deploy and note the production API URL (e.g. `https://upchuck-api.vercel.app`).
6. Verify `GET https://upchuck-api.vercel.app/api/health` and `GET https://upchuck-api.vercel.app/api/menu`.

### Project 2 — Frontend Web App (`upchuck-web`)

1. Import the same repository as a **second** Vercel project.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite**.
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Add environment variable:
   - `VITE_API_BASE_URL` = `https://upchuck-api.vercel.app` (your deployed backend project URL, no trailing slash).
7. Deploy.
8. Return to **Project 1 (`upchuck-api`)** and confirm `ALLOWED_ORIGINS` matches the deployed frontend origin exactly, then redeploy backend if updated.

## Pre-Launch Configuration Checklist

- Replace placeholder contact address, phone number, email, hours, and social links in `frontend/src/data/siteConfig.ts`.
- Connect a live ordering/checkout endpoint when ready (the current Order Drawer explicitly operates as a preview bag).
- Keep all real API credentials and secrets out of Git.

## Limitations & Notes

- Checkout inside the Order Drawer is intentionally a preview bag (no real payment provider, restaurant address, phone number, social handles, or delivery partner were invented).
- Under `prefers-reduced-motion: reduce`, the pinned GSAP scroll choreography gracefully switches to a static interactive tab/layer explorer.
