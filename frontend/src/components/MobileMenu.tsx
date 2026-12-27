import { useEffect, useRef } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';

interface MobileMenuProps {
  isOpen: boolean;
  activeSection: string;
  onClose: () => void;
  onOpenOrder: () => void;
}

export function MobileMenu({
  isOpen,
  activeSection,
  onClose,
  onOpenOrder,
}: MobileMenuProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen navigation"
      className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#0F120D] px-6 py-6 text-[#FBF7EE] sm:px-10 sm:py-8"
    >
      {/* Subtle monster-green ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-32 top-1/4 h-[420px] w-[420px] rounded-full bg-[#7ED321]/10 blur-[120px]"
      />

      {/* Top row */}
      <div className="relative z-10 flex items-center justify-between">
        <a
          href="#home"
          onClick={onClose}
          className="flex items-center gap-3"
        >
          <img
            src={SITE_CONFIG.logoSrc}
            onError={(e) => {
              e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
            }}
            alt="UPCHUCK mascot logo"
            width={44}
            height={44}
            className="h-11 w-11 object-contain logo-mark-dark"
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-xl font-extrabold tracking-tight">
              {SITE_CONFIG.brandName}
            </span>
            <span className="font-display text-xs italic text-[#D6CFAF]/80">
              {SITE_CONFIG.tagline}
            </span>
          </span>
        </a>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FBF7EE]/20 text-[#FBF7EE] transition-colors hover:border-[#7ED321] hover:bg-[#7ED321] hover:text-[#0F120D] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main links */}
      <nav aria-label="Overlay navigation" className="relative z-10 my-auto py-8">
        <p className="font-mono-label mb-5 text-[11px] text-[#7ED321]">
          Navigate UPCHUCK
        </p>
        <ul className="space-y-2 sm:space-y-3">
          {NAV_LINKS.map((link, idx) => {
            const active = activeSection === link.id;
            return (
              <li key={link.id}>
                <a
                  href={link.href}
                  onClick={onClose}
                  className="group flex items-baseline gap-4 py-1.5 transition-colors"
                >
                  <span className="font-mono-label text-xs text-[#FBF7EE]/40 group-hover:text-[#F4B829]">
                    0{idx + 1}
                  </span>
                  <span
                    className={`font-display text-4xl font-bold tracking-tight transition-all duration-300 group-hover:translate-x-2 sm:text-6xl ${
                      active
                        ? 'italic text-[#F4B829]'
                        : 'text-[#FBF7EE] group-hover:text-[#7ED321]'
                    }`}
                  >
                    {link.label}
                  </span>
                </a>
              </li>
            );
          })}
          <li>
            <a
              href="#build"
              onClick={onClose}
              className="group flex items-baseline gap-4 py-1.5"
            >
              <span className="font-mono-label text-xs text-[#FBF7EE]/40 group-hover:text-[#F4B829]">
                05
              </span>
              <span className="font-display text-4xl font-bold tracking-tight text-[#FBF7EE]/85 transition-all duration-300 group-hover:translate-x-2 group-hover:text-[#7ED321] sm:text-6xl">
                The Build
              </span>
            </a>
          </li>
        </ul>
      </nav>

      {/* Bottom row */}
      <div className="relative z-10 flex flex-col gap-5 border-t border-[#FBF7EE]/12 pt-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1 text-sm text-[#D6CFAF]/75">
          <p className="font-mono-label text-[10px] text-[#FBF7EE]/45">
            Direct Contact (Configurable)
          </p>
          <p>{SITE_CONFIG.contactPlaceholders.email}</p>
          <p className="text-xs text-[#D6CFAF]/55">
            {SITE_CONFIG.contactPlaceholders.address}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenOrder();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F4B829] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#171612] transition-transform hover:scale-[1.03] cursor-pointer"
        >
          <span>Order Now</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
