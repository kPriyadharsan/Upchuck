export type MenuCategory = 'burgers' | 'fries' | 'sides';

export interface MenuCategorySummary {
  id: 'all' | MenuCategory;
  label: string;
  count: number;
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  currency: 'USD';
  category: MenuCategory;
  categoryLabel: string;
  imageUrl: string;
  imageAlt: string;
  badge?: string;
  featured: boolean;
  calories: string;
  prepTime: string;
  ingredients: string[];
  tags: string[];
}

export interface MenuResponse {
  items: MenuItem[];
  categories: MenuCategorySummary[];
  total: number;
  activeCategory: 'all' | MenuCategory;
  service: 'upchuck-api';
  updatedAt: string;
}

export interface HealthResponse {
  status: 'ok';
  service: 'upchuck-api';
  version: string;
  environment: string;
  timestamp: string;
  corsConfigured: boolean;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
}
