import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONFIG } from '../data/siteConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export function FoodShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !imageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        imageRef.current,
        { yPercent: -6, scale: 1.1 },
        {
          yPercent: 6,
          scale: 1.04,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      data-nav-theme="dark"
      className="relative overflow-hidden bg-[#0F120D] text-[#FBF7EE] surface-grain"
    >
      {/* Parallax macro food photography */}
      <div className="relative h-[58svh] min-h-[420px] w-full overflow-hidden lg:h-[70svh]">
        <img
          ref={imageRef}
          src={SITE_CONFIG.showcaseImageSrc}
          alt="Macro close-up of a double smash burger dripping with melted cheddar next to crispy golden fries on a wooden board"
          width={1440}
          height={810}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center will-change-transform"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F120D] via-[#0F120D]/35 to-[#0F120D]/45" />

        <div className="absolute inset-0 mx-auto flex max-w-[1380px] flex-col justify-end px-5 pb-12 sm:px-8 sm:pb-16">
          <p className="font-mono-label text-[11px] font-semibold text-[#7ED321]">
            № 07 — The Showcase
          </p>
          <h2 className="font-display mt-3 max-w-[780px] text-[clamp(2.4rem,5.4vw,4.9rem)] font-extrabold leading-[0.96] tracking-[-0.025em]">
            Dripping cheddar.
            <span className="block italic text-[#F4B829]">Unmistakable crunch.</span>
          </h2>
        </div>
      </div>

      {/* Three editorial detail pillars */}
      <div className="mx-auto grid max-w-[1380px] gap-6 border-t border-[#FBF7EE]/10 px-5 py-14 sm:grid-cols-3 sm:px-8 sm:py-16">
        {SITE_CONFIG.showcaseHighlights.map((item) => (
          <div
            key={item.number}
            className="rounded-2xl border border-[#FBF7EE]/10 bg-[#171B14]/75 p-6 transition-colors hover:border-[#7ED321]/40"
          >
            <span className="font-mono-label text-[11px] font-semibold text-[#F4B829]">
              {item.number}
            </span>
            <h3 className="font-display mt-3 text-xl font-bold tracking-tight text-[#FBF7EE]">
              {item.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#D8D0BE]/80">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
