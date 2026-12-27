import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import type { CartItem } from '../types/menu';

interface OrderDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function OrderDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: OrderDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [previewSubmitted, setPreviewSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPreviewSubmitted(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0,
  );
  const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UPCHUCK order bag"
      className="fixed inset-0 z-[90] flex justify-end"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-[#FBF7EE] text-[#171612] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E4DAC5] px-6 py-5">
          <div className="flex items-center gap-3">
            <img
              src={SITE_CONFIG.logoSrc}
              onError={(e) => {
                e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
              }}
              alt="UPCHUCK"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Your Bag
              </h2>
              <p className="font-mono-label mt-1 text-[10px] text-[#5C574D]">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#171612]/15 text-[#171612] transition-colors hover:bg-[#171612] hover:text-[#FBF7EE] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {previewSubmitted ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <CheckCircle2
                className="h-12 w-12 text-[#488512]"
                aria-hidden="true"
              />
              <h3 className="font-display mt-4 text-2xl font-bold">
                Preview bag ready!
              </h3>
              <p className="mt-2 max-w-[300px] text-sm leading-relaxed text-[#5C574D]">
                Ordering checkout is not connected to a live payment or kitchen
                partner in this brand demo. Connect your preferred ordering
                endpoint before launching publicly.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClearCart();
                  setPreviewSubmitted(false);
                  onClose();
                }}
                className="mt-6 rounded-full bg-[#171612] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#FBF7EE] cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2EBDC] text-[#5C574D]">
                <ShoppingBag className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="font-display mt-4 text-2xl font-bold">
                Bag is hungry.
              </h3>
              <p className="mt-2 max-w-[260px] text-sm text-[#5C574D]">
                Add a smash burger, loaded fries, or signature sides from the
                menu to start your order.
              </p>
              <a
                href="#menu"
                onClick={onClose}
                className="mt-6 rounded-full bg-[#171612] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#FBF7EE] transition-colors hover:bg-[#488512]"
              >
                Browse Menu
              </a>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex gap-3.5 rounded-2xl border border-[#E4DAC5] bg-[#FFFDF8] p-3"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    width={80}
                    height={60}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold leading-snug">
                          {item.name}
                        </h3>
                        <p className="font-mono-label mt-0.5 text-[10px] text-[#5C574D]">
                          {formatUsd(item.price)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="rounded-full p-1 text-[#5C574D] transition-colors hover:bg-[#D1382B]/10 hover:text-[#D1382B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#E4DAC5] bg-[#FBF7EE] px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[#171612] hover:bg-[#171612]/10 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="min-w-[18px] text-center text-xs font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[#171612] hover:bg-[#171612]/10 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-display text-base font-extrabold text-[#171612]">
                        {formatUsd(item.price * quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer summary */}
        {!previewSubmitted && items.length > 0 && (
          <div className="border-t border-[#E4DAC5] bg-[#F2EBDC]/75 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C574D]">Estimated subtotal</span>
              <span className="font-display text-xl font-extrabold text-[#171612]">
                {formatUsd(subtotal)}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#5C574D]">
              Preview checkout only — taxes, pickup address, and payment
              provider are configurable before production launch.
            </p>
            <button
              type="button"
              onClick={() => setPreviewSubmitted(true)}
              className="mt-4 w-full rounded-full bg-[#171612] py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#FBF7EE] transition-colors hover:bg-[#488512] cursor-pointer"
            >
              Confirm Preview Bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
