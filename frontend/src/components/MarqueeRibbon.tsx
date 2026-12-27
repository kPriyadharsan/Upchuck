import { SITE_CONFIG } from '../data/siteConfig';

function Starburst() {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="animate-spin-burst h-7 w-7 shrink-0 text-[#FBF7EE] sm:h-9 sm:w-9"
      fill="none"
    >
      {Array.from({ length: 12 }).map((_, i) => (
        <line
          key={i}
          x1="20"
          y1="3"
          x2="20"
          y2="14"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          transform={`rotate(${i * 30} 20 20)`}
        />
      ))}
    </svg>
  );
}

export function MarqueeRibbon() {
  const repeated = [...SITE_CONFIG.marqueeWords, ...SITE_CONFIG.marqueeWords];

  return (
    <div
      className="relative z-10 overflow-hidden bg-[#0F120D] py-5 text-[#F4B829] sm:py-7"
      aria-hidden="true"
    >
      <div className="animate-upchuck-marquee items-center">
        {[0, 1].map((loopIdx) => (
          <div key={loopIdx} className="flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14">
            {repeated.map((word, idx) => (
              <div key={`${loopIdx}-${idx}`} className="flex items-center gap-10 sm:gap-14">
                <span className="font-display text-4xl font-semibold italic tracking-tight sm:text-6xl">
                  {word}
                </span>
                <Starburst />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
