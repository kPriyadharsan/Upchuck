import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONFIG } from '../data/siteConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export function BrandStorySection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.story-reveal', {
        y: 32,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 76%',
          once: true,
        },
      });

      gsap.fromTo(
        '.story-image-frame',
        { clipPath: 'inset(10% 0% 0% 0% round 28px)', scale: 1.06 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 28px)',
          scale: 1,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.story-image-frame',
            start: 'top 80%',
            once: true,
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="story"
      ref={sectionRef}
      data-nav-theme="light"
      className="scroll-mt-20 bg-[#F2EBDC] px-5 py-20 text-[#171612] sm:px-8 sm:py-28"
    >
      <div className="mx-auto grid max-w-[1380px] items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        {/* Left editorial story */}
        <div>
          <div className="story-reveal flex items-center gap-3">
            <span className="font-mono-label text-[11px] font-semibold text-[#488512]">
              № 06
            </span>
            <span className="h-px w-8 bg-[#171612]/25" aria-hidden="true" />
            <span className="font-mono-label text-[11px] text-[#5C574D]">
              Our Story
            </span>
          </div>

          <h2 className="story-reveal font-display mt-4 text-[clamp(2.6rem,5.2vw,4.7rem)] font-extrabold leading-[0.98] tracking-[-0.025em]">
            Feed the monster.
            <span className="block italic text-[#D1382B]">Respect the crust.</span>
          </h2>

          <p className="story-reveal mt-6 max-w-[560px] text-base leading-relaxed text-[#3D3932] sm:text-lg">
            UPCHUCK started with one loud obsession: the contrast between a
            paper-thin lacy beef edge seared on blazing iron and the soft,
            buttery snap of toasted sesame brioche.
          </p>

          <p className="story-reveal mt-4 max-w-[560px] text-sm leading-relaxed text-[#5C574D] sm:text-base">
            No limp garnishes. No drowned soggy heels. Every layer earns its
            exact floor in the stack—cold butter lettuce up top, sharp shaved
            onion cutting through dome-melted cheddar, and our smoky speckled
            house sauce anchoring the bottom bun.
          </p>

          {/* Metrics strip */}
          <div className="story-reveal mt-10 grid grid-cols-3 gap-5 border-t border-[#171612]/12 pt-8">
            {SITE_CONFIG.storyMetrics.map((metric) => (
              <div key={metric.label}>
                <p className="font-display text-3xl font-black tracking-tight text-[#171612] sm:text-4xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs leading-snug text-[#5C574D]">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>

          {/* Mascot editorial stamp */}
          <div className="story-reveal mt-9 inline-flex items-center gap-3.5 rounded-full border border-[#171612]/12 bg-[#FBF7EE] py-2 pl-2 pr-5 shadow-sm">
            <img
              src={SITE_CONFIG.logoSrc}
              onError={(e) => {
                e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
              }}
              alt="UPCHUCK mascot stamp"
              width={40}
              height={40}
              loading="lazy"
              className="h-10 w-10 object-contain logo-mark-cream"
            />
            <div>
              <p className="font-mono-label text-[10px] font-semibold text-[#488512]">
                Original Mascot Stamp
              </p>
              <p className="font-display text-sm font-bold italic text-[#171612]">
                Playful appetite. Serious craft.
              </p>
            </div>
          </div>
        </div>

        {/* Right image composition */}
        <div className="relative">
          <div className="story-image-frame reveal-image relative aspect-[5/6] w-full overflow-hidden rounded-[28px] bg-[#171B14] shadow-[0_32px_68px_rgba(23,22,18,0.18)]">
            <img
              src={SITE_CONFIG.storyImageSrc}
              alt="Freshly smashed UPCHUCK burgers finishing on a dark wooden serving board with seasoning dust"
              width={1000}
              height={1200}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0F120D]/80 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-[#FBF7EE]">
              <div>
                <p className="font-mono-label text-[10px] text-[#7ED321]">
                  Craft Note
                </p>
                <p className="font-display text-lg font-bold italic leading-tight">
                  Seasoned loud. Served hot.
                </p>
              </div>
              <span className="font-mono-label shrink-0 rounded-full border border-[#FBF7EE]/25 bg-[#0F120D]/55 px-3 py-1 text-[10px] backdrop-blur-sm">
                Est. Fresh
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
