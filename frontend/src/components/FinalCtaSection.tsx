import { ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useMagnetic } from '../hooks/useMagnetic';

interface FinalCtaSectionProps {
  onOpenOrder: () => void;
}

export function FinalCtaSection({ onOpenOrder }: FinalCtaSectionProps) {
  const orderMag = useMagnetic<HTMLButtonElement>(0.24);

  return (
    <section
      data-nav-theme="dark"
      className="relative overflow-hidden border-t border-[#FBF7EE]/10 bg-[#0F120D] px-5 py-24 text-center text-[#FBF7EE] surface-grain sm:px-8 sm:py-32"
    >
      {/* Monster-green + golden radial aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(126,211,33,0.18)_0%,rgba(244,184,41,0.08)_40%,transparent_72%)] blur-[44px] sm:h-[640px] sm:w-[640px]"
      />

      <div className="relative z-10 mx-auto flex max-w-[780px] flex-col items-center">
        <img
          src={SITE_CONFIG.logoSrc}
          onError={(e) => {
            e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
          }}
          alt="UPCHUCK mascot crown emblem"
          width={120}
          height={120}
          loading="lazy"
          className="h-24 w-24 object-contain logo-mark-dark sm:h-28 sm:w-28"
        />

        <p className="font-mono-label mt-6 text-[11px] font-semibold text-[#7ED321]">
          № 08 — Last Call
        </p>

        <h2 className="font-display mt-3 text-[clamp(3rem,7.2vw,6.2rem)] font-black leading-[0.92] tracking-[-0.03em]">
          READY TO
          <span className="block italic text-[#F4B829]">CHOMP?</span>
        </h2>

        <p className="mt-5 max-w-[460px] text-base leading-relaxed text-[#DDD6C5]/80 sm:text-lg">
          Eight crisp, melty, cast-iron seared layers waiting for your tray.
          Start your UPCHUCK bag and build your stack.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            ref={orderMag.ref}
            type="button"
            onClick={onOpenOrder}
            onPointerMove={orderMag.onPointerMove}
            onPointerLeave={orderMag.onPointerLeave}
            className="magnetic-transition inline-flex items-center gap-2.5 rounded-full bg-[#7ED321] px-8 py-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0F120D] shadow-[0_18px_40px_rgba(126,211,33,0.28)] hover:bg-[#F4B829] cursor-pointer"
          >
            <span>Order Now</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href="#build"
            className="inline-flex items-center rounded-full border border-[#FBF7EE]/25 px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#FBF7EE] transition-colors hover:border-[#F4B829] hover:text-[#F4B829]"
          >
            Replay the Build
          </a>
        </div>
      </div>
    </section>
  );
}
