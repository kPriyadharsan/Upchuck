import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, Plus, RefreshCw } from 'lucide-react';
import { fetchMenu } from '../services/menuApi';
import type { MenuCategory, MenuCategorySummary, MenuItem } from '../types/menu';

interface MenuSectionProps {
  onAddToCart: (item: MenuItem) => void;
}

function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(price);
}

export function MenuSection({ onAddToCart }: MenuSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | MenuCategory>('all');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategorySummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const loadMenu = useCallback(
    async (category: 'all' | MenuCategory, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchMenu(category, signal);
        setItems(data.items);
        setCategories(data.categories);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load the UPCHUCK menu right now.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadMenu(activeCategory, controller.signal);
    return () => controller.abort();
  }, [activeCategory, loadMenu, retryToken]);

  const handleAdd = (item: MenuItem) => {
    onAddToCart(item);
    setAddedId(item.id);
    window.setTimeout(() => {
      setAddedId((curr) => (curr === item.id ? null : curr));
    }, 1100);
  };

  return (
    <section
      id="menu"
      data-nav-theme="light"
      className="scroll-mt-20 bg-[#FBF7EE] px-5 py-20 text-[#171612] sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-[1380px]">
        {/* Section header */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono-label text-[11px] font-semibold text-[#D1382B]">
                № 05
              </span>
              <span className="h-px w-8 bg-[#171612]/20" aria-hidden="true" />
              <span className="font-mono-label text-[11px] text-[#5C574D]">
                Signature Menu
              </span>
            </div>
            <h2 className="font-display mt-3 text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.025em]">
              Heavy hitters.
              <span className="block italic text-[#488512]">Zero filler.</span>
            </h2>
          </div>

          <p className="max-w-[380px] text-sm leading-relaxed text-[#5C574D] sm:text-base">
            Pulled live from the UPCHUCK serverless menu API. Pick your stack,
            pair it with loud fries, and build your bag.
          </p>
        </div>

        {/* Category tabs */}
        <div className="mt-10 flex flex-wrap items-center gap-2 border-b border-[#E4DAC5] pb-5"
          role="tablist"
          aria-label="Filter menu by category"
        >
          {(categories.length > 0
            ? categories
            : [
                { id: 'all' as const, label: 'All Menu', count: 6 },
                { id: 'burgers' as const, label: 'Burgers', count: 4 },
                { id: 'fries' as const, label: 'Fries', count: 1 },
                { id: 'sides' as const, label: 'Sides', count: 1 },
              ]
          ).map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#171612] text-[#FBF7EE] shadow-sm'
                    : 'border border-[#171612]/15 bg-transparent text-[#3C3831] hover:border-[#171612]/40 hover:bg-[#171612]/5'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono-label text-[10px] ${
                    isActive ? 'text-[#F4B829]' : 'text-[#5C574D]'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div
            aria-live="polite"
            aria-label="Loading menu items"
            className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[26px] border border-[#E4DAC5] bg-[#F3ECE0] animate-pulse"
              >
                <div className="aspect-[4/3] w-full bg-[#E4DAC5]" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-20 rounded bg-[#DDD2BC]" />
                  <div className="h-6 w-3/4 rounded bg-[#DDD2BC]" />
                  <div className="h-4 w-full rounded bg-[#DDD2BC]" />
                  <div className="h-10 w-full rounded-full bg-[#DDD2BC] pt-2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Honest error state with retry */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-10 flex flex-col items-start gap-4 rounded-3xl border border-[#D1382B]/25 bg-[#D1382B]/5 p-8 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3.5">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#D1382B]"
                aria-hidden="true"
              />
              <div>
                <h3 className="font-display text-lg font-bold text-[#171612]">
                  Menu API unavailable
                </h3>
                <p className="mt-1 max-w-[540px] text-sm text-[#5C574D]">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#171612] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FBF7EE] transition-colors hover:bg-[#D1382B] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Menu cards grid */}
        {!loading && !error && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const justAdded = addedId === item.id;
              return (
                <article
                  key={item.id}
                  data-cursor="active"
                  className="group flex flex-col overflow-hidden rounded-[26px] border border-[#E4DAC5] bg-[#FFFDF8] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#171612]/25 hover:shadow-[0_24px_48px_rgba(23,22,18,0.1)]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#171B14]">
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      width={960}
                      height={720}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />
                    {item.badge && (
                      <span className="font-mono-label absolute left-4 top-4 rounded-full bg-[#FBF7EE]/95 px-3 py-1 text-[10px] font-semibold text-[#171612] shadow-sm">
                        {item.badge}
                      </span>
                    )}
                    <span className="font-mono-label absolute bottom-3 left-4 text-[10px] text-[#FBF7EE]/90">
                      {item.categoryLabel}
                    </span>
                    <span className="font-mono-label absolute bottom-3 right-4 text-[10px] text-[#FBF7EE]/85">
                      {item.calories}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-2xl font-bold leading-tight tracking-tight text-[#171612]">
                        {item.name}
                      </h3>
                      <span className="font-display shrink-0 text-xl font-extrabold text-[#D1382B]">
                        {formatPrice(item.price, item.currency)}
                      </span>
                    </div>

                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#5C574D]">
                      {item.description}
                    </p>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#EFE7D6] pt-4">
                      <span className="font-mono-label text-[10px] text-[#5C574D]">
                        {item.prepTime} grill
                      </span>

                      <button
                        type="button"
                        onClick={() => handleAdd(item)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] transition-all cursor-pointer ${
                          justAdded
                            ? 'bg-[#7ED321] text-[#0F120D]'
                            : 'bg-[#171612] text-[#FBF7EE] hover:bg-[#F4B829] hover:text-[#171612]'
                        }`}
                      >
                        {justAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add to Bag</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
