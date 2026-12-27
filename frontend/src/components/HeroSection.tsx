import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useMagnetic } from '../hooks/useMagnetic';
import { useReducedMotion } from '../hooks/useReducedMotion';

const HERO_STAGES = [
  { id: '01', label: 'CHOMP', href: '#home', active: true },
  { id: '02', label: 'BUILD', href: '#build', active: false },
  { id: '03', label: 'SERVE', href: '#menu', active: false },
] as const;

const FLOATING_SEEDS = [
  { top: '16%', left: '14%', rotate: '28deg', scale: 1.0 },
  { top: '12%', right: '18%', rotate: '-35deg', scale: 0.9 },
  { top: '34%', right: '6%', rotate: '52deg', scale: 1.1 },
  { top: '68%', left: '10%', rotate: '-20deg', scale: 0.85 },
  { bottom: '18%', right: '12%', rotate: '14deg', scale: 1.05 },
  { bottom: '14%', left: '24%', rotate: '-60deg', scale: 0.78 },
] as const;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const burgerTiltRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const primaryMag = useMagnetic<HTMLAnchorElement>(0.2);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 34,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.09,
        clearProps: 'transform',
      });

      gsap.from('.hero-burger-entrance', {
        scale: 0.88,
        y: 28,
        opacity: 0,
        duration: 1.1,
        ease: 'power3.out',
        delay: 0.12,
        clearProps: 'transform',
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleBurgerPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const node = burgerTiltRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const nx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const rx = (-ny * 9).toFixed(2);
    const ry = (nx * 11).toFixed(2);
    node.style.transform = `perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.02, 1.02, 1.02)`;
  };

  const handleBurgerPointerLeave = () => {
    const node = burgerTiltRef.current;
    if (!node) return;
    node.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      data-nav-theme="dark"
      className="relative z-20 overflow-hidden rounded-b-[28px] bg-[#0F120D] text-[#FBF7EE] shadow-[0_32px_80px_rgba(15,18,13,0.45)] surface-grain sm:rounded-b-[42px]"
      onPointerMove={handleBurgerPointerMove}
      onPointerLeave={handleBurgerPointerLeave}
    >
      {/* Warm ember + subtle monster-green ambient lighting behind central burger */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] top-[14%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(230,110,25,0.22)_0%,rgba(126,211,33,0.09)_38%,transparent_72%)] blur-[34px] lg:h-[680px] lg:w-[680px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 bottom-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(126,211,33,0.09)_0%,transparent_70%)] blur-[48px]"
      />

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1380px] flex-col justify-center px-5 pb-20 pt-28 sm:px-8 lg:grid lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-6 lg:pb-16 lg:pt-24">
        {/* Left editorial column */}
        <div className="relative z-10 flex flex-col items-start">
          <div className="hero-enter mb-5 flex items-center gap-3">
            <span className="font-mono-label text-[11px] font-semibold text-[#F4B829]">
              01
            </span>
            <span className="h-px w-10 bg-[#7ED321]/70" aria-hidden="true" />
            <span className="font-mono-label text-[11px] text-[#E9E2D1]/80">
              The Monster Smash
            </span>
          </div>

          <h1 className="hero-enter font-display text-[clamp(3.35rem,7.8vw,6.8rem)] font-black leading-[0.88] tracking-[-0.03em] text-[#FBF7EE]">
            <span className="block">BUILT</span>
            <span className="block">TO BE</span>
            <span className="block text-[#F4B829]">DEVOURED.</span>
          </h1>

          <p className="hero-enter mt-6 max-w-[440px] text-base leading-relaxed text-[#DDD6C5]/85 sm:text-lg">
            Smashed crisp on ripping-hot cast iron. Stacked in eight bold
            layers built to hold every drip.
          </p>

          <div className="hero-enter mt-8 flex flex-wrap items-center gap-3.5">
            <a
              ref={primaryMag.ref}
              href="#menu"
              onPointerMove={primaryMag.onPointerMove}
              onPointerLeave={primaryMag.onPointerLeave}
              className="magnetic-transition inline-flex items-center gap-2.5 rounded-full bg-[#FBF7EE] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#171612] shadow-[0_14px_30px_rgba(0,0,0,0.3)] hover:bg-[#7ED321]"
            >
              <span>Explore Menu</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href="#story"
              className="inline-flex items-center gap-2 rounded-full border border-[#FBF7EE]/25 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#FBF7EE] transition-colors hover:border-[#F4B829] hover:text-[#F4B829]"
            >
              <span>Our Story</span>
            </a>
          </div>
        </div>

        {/* Right / central dominant burger visual */}
        <div className="relative mt-10 flex items-center justify-center lg:mt-0 lg:pr-12 xl:pr-20">
          {/* Mascot crest badge anchored cleanly outside ring */}
          <div className="hero-enter absolute -top-3 left-0 z-20 hidden items-center gap-2 rounded-full border border-[#7ED321]/30 bg-[#171B14]/90 px-3 py-1.5 backdrop-blur-sm sm:flex lg:-left-4 lg:top-2">
            <img
              src={SITE_CONFIG.logoSrc}
              onError={(e) => {
                e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
              }}
              alt=""
              aria-hidden="true"
              width={26}
              height={26}
              className="h-6.5 w-6.5 object-contain"
            />
            <span className="font-mono-label text-[10px] text-[#7ED321]">
              House Certified
            </span>
          </div>

          <div className="hero-burger-entrance relative flex aspect-square w-full max-w-[420px] items-center justify-center sm:max-w-[500px] lg:max-w-[580px]">
            {/* Rotating circular SVG typography ring */}
            <svg
              viewBox="0 0 400 400"
              aria-hidden="true"
              className="animate-spin-ring pointer-events-none absolute inset-0 h-full w-full opacity-55"
            >
              <defs>
                <path
                  id="upchuck-hero-ring"
                  d="M200,200 m-166,0 a166,166 0 1,1 332,0 a166,166 0 1,1 -332,0"
                />
              </defs>
              <text
                fill="#F4B829"
                fontSize="11.5"
                fontWeight="600"
                letterSpacing="5.6"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <textPath href="#upchuck-hero-ring" startOffset="0%">
                  FRESH OFF THE GRILL • EIGHT LAYERS • STACKED TO BE CHOMPED •
                </textPath>
              </text>
            </svg>

            {/* Decorative sesame seed specks */}
            {FLOATING_SEEDS.map((seed, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="pointer-events-none absolute h-1.5 w-3 rounded-full bg-[#F4E1B6]/70 shadow-sm"
                style={{
                  top: 'top' in seed ? seed.top : undefined,
                  bottom: 'bottom' in seed ? seed.bottom : undefined,
                  left: 'left' in seed ? seed.left : undefined,
                  right: 'right' in seed ? seed.right : undefined,
                  transform: `rotate(${seed.rotate}) scale(${seed.scale})`,
                }}
              />
            ))}

            {/* 3D tilt floating hero burger */}
            <div
              ref={burgerTiltRef}
              data-cursor="active"
              className="relative z-10 w-[86%] transition-transform duration-200 ease-out"
              style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
            >
              <img
                src={SITE_CONFIG.heroBurgerSrc}
                alt="UPCHUCK signature eight-layer smash burger with toasted sesame brioche bun, crisp butter lettuce, ripe vine tomato, melted golden cheddar, shaved red onion, seared beef patty, and signature sauce"
                width={840}
                height={755}
                loading="eager"
                decoding="async"
                className="h-auto w-full select-none object-contain drop-shadow-[0_34px_54px_rgba(0,0,0,0.62)]"
                draggable={false}
              />
            </div>
          </div>

          {/* Right-side vertical stage indicator with generous clearance */}
          <div className="absolute -right-2 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-3.5 xl:flex">
            {HERO_STAGES.map((stage) => (
              <a
                key={stage.id}
                href={stage.href}
                className={`group flex items-center gap-2.5 font-mono-label text-[10px] transition-colors ${
                  stage.active
                    ? 'text-[#FBF7EE]'
                    : 'text-[#FBF7EE]/40 hover:text-[#F4B829]'
                }`}
              >
                <span>{stage.id}</span>
                <span>{stage.label}</span>
                <span
                  className={`h-px transition-all ${
                    stage.active
                      ? 'w-7 bg-[#F4B829]'
                      : 'w-3 bg-[#FBF7EE]/25 group-hover:w-5 group-hover:bg-[#F4B829]'
                  }`}
                />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom circular scroll trigger */}
      <a
        href="#build"
        aria-label="Scroll to take the burger apart"
        className="group absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5"
      >
        <span className="font-mono-label text-[9px] text-[#E9E2D1]/70 transition-colors group-hover:text-[#7ED321]">
          Scroll to break it apart
        </span>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FBF7EE] text-[#171612] shadow-lg transition-all duration-300 group-hover:translate-y-1 group-hover:bg-[#7ED321]">
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </span>
      </a>
    </section>
  );
}
