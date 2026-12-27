import { ArrowRight, Menu, ShoppingBag } from 'lucide-react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';
import { useMagnetic } from '../hooks/useMagnetic';

interface NavbarProps {
  theme: 'dark' | 'light';
  activeSection: string;
  cartCount: number;
  onOpenOrder: () => void;
  onOpenMobileMenu: () => void;
}

export function Navbar({
  theme,
  activeSection,
  cartCount,
  onOpenOrder,
  onOpenMobileMenu,
}: NavbarProps) {
  const isLight = theme === 'light';
  const orderMag = useMagnetic<HTMLButtonElement>(0.22);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8 sm:pt-5 pointer-events-none">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4">
        {/* Brand logo (original mascot, zero distortion) */}
        <a
          href="#home"
          className="pointer-events-auto group flex items-center gap-2.5 rounded-full pr-2 transition-opacity hover:opacity-95"
          aria-label="UPCHUCK — Back to top"
        >
          <img
            src={SITE_CONFIG.logoSrc}
            onError={(e) => {
              e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
            }}
            alt="UPCHUCK mascot logo"
            width={44}
            height={44}
            className={`h-10 w-10 sm:h-11 sm:w-11 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 ${
              isLight ? 'logo-mark-cream' : 'logo-mark-dark'
            }`}
          />
          <span className="flex flex-col leading-none">
            <span
              className={`font-display text-lg font-extrabold tracking-tight transition-colors duration-300 sm:text-xl ${
                isLight ? 'text-[#171612]' : 'text-[#FBF7EE]'
              }`}
            >
              {SITE_CONFIG.brandName}
            </span>
            <span
              className={`font-display text-[11px] italic tracking-wide transition-colors duration-300 ${
                isLight ? 'text-[#5C574D]' : 'text-[#D6CFAF]/80'
              }`}
            >
              {SITE_CONFIG.tagline}
            </span>
          </span>
        </a>

        {/* Centered floating pill navigation (desktop) */}
        <nav
          aria-label="Primary navigation"
          className={`pointer-events-auto hidden md:flex items-center gap-1 rounded-full border p-1.5 backdrop-blur-md transition-all duration-300 ${
            isLight
              ? 'border-[#171612]/10 bg-[#FBF7EE]/85 shadow-[0_8px_30px_rgba(23,22,18,0.08)]'
              : 'border-[#FBF7EE]/12 bg-[#161913]/75 shadow-[0_8px_30px_rgba(0,0,0,0.3)]'
          }`}
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F4B829] text-[#171612] shadow-sm'
                    : isLight
                      ? 'text-[#3C3831] hover:text-[#171612] hover:bg-[#171612]/5'
                      : 'text-[#E7E0D0]/85 hover:text-[#FBF7EE] hover:bg-[#FBF7EE]/10'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            ref={orderMag.ref}
            type="button"
            onClick={onOpenOrder}
            onPointerMove={orderMag.onPointerMove}
            onPointerLeave={orderMag.onPointerLeave}
            className={`magnetic-transition inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] cursor-pointer sm:px-5 ${
              isLight
                ? 'bg-[#171612] text-[#FBF7EE] shadow-[0_10px_24px_rgba(23,22,18,0.18)] hover:bg-[#2A261F]'
                : 'bg-[#FBF7EE] text-[#171612] shadow-[0_10px_24px_rgba(0,0,0,0.28)] hover:bg-[#F4B829]'
            }`}
          >
            {cartCount > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bag ({cartCount})</span>
              </span>
            ) : (
              <>
                <span>Order Now</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 cursor-pointer ${
              isLight
                ? 'border-[#171612]/15 bg-[#FBF7EE]/85 text-[#171612] hover:bg-[#171612] hover:text-[#FBF7EE]'
                : 'border-[#FBF7EE]/18 bg-[#161913]/75 text-[#FBF7EE] hover:bg-[#FBF7EE]/15'
            }`}
          >
            <Menu className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
