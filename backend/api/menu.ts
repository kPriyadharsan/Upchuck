import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  MENU_CATEGORY_LABELS,
  MENU_ITEMS,
  VALID_MENU_CATEGORIES,
} from './_data/menu.js';
import { applyCors } from './_lib/cors.js';
import type {
  ApiErrorResponse,
  MenuCategory,
  MenuCategorySummary,
  MenuResponse,
} from './_types/menu.js';

function getSingleQueryParam(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value === 'string') return value.trim().toLowerCase();
  if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') {
    return value[0].trim().toLowerCase();
  }
  return undefined;
}

function buildCategories(): MenuCategorySummary[] {
  const counts: Record<MenuCategory, number> = {
    burgers: 0,
    fries: 0,
    sides: 0,
  };

  for (const item of MENU_ITEMS) {
    counts[item.category] += 1;
  }

  return [
    { id: 'all', label: 'All Menu', count: MENU_ITEMS.length },
    ...(Object.keys(MENU_CATEGORY_LABELS) as MenuCategory[]).map((cat) => ({
      id: cat,
      label: MENU_CATEGORY_LABELS[cat],
      count: counts[cat],
    })),
  ];
}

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

  const rawCategory = getSingleQueryParam(req.query.category) ?? 'all';

  if (!VALID_MENU_CATEGORIES.has(rawCategory)) {
    const err: ApiErrorResponse = {
      error: `Invalid category "${rawCategory}". Allowed values: all, burgers, fries, sides.`,
      code: 'INVALID_CATEGORY',
    };
    res.status(400).json(err);
    return;
  }

  const activeCategory = rawCategory as 'all' | MenuCategory;
  const featuredOnly = getSingleQueryParam(req.query.featured) === 'true';

  const filtered = MENU_ITEMS.filter((item) => {
    if (activeCategory !== 'all' && item.category !== activeCategory) {
      return false;
    }
    if (featuredOnly && !item.featured) {
      return false;
    }
    return true;
  });

  const payload: MenuResponse = {
    items: filtered,
    categories: buildCategories(),
    total: filtered.length,
    activeCategory,
    service: 'upchuck-api',
    updatedAt: new Date().toISOString(),
  };

  res.setHeader(
    'Cache-Control',
    'public, s-maxage=60, stale-while-revalidate=300',
  );
  res.status(200).json(payload);
}
