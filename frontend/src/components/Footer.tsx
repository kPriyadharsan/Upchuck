import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';

export function Footer() {
  return (
    <footer
      id="contact"
      data-nav-theme="dark"
      className="border-t border-[#FBF7EE]/10 bg-[#0B0D09] px-5 py-16 text-[#FBF7EE] sm:px-8"
    >
      <div className="mx-auto max-w-[1380px]">
        <div className="grid gap-10 md:grid-cols-[1.3fr_0.8fr_1fr_0.9fr]">
          {/* Brand column */}
          <div>
            <a href="#home" className="inline-flex items-center gap-3">
              <img
                src={SITE_CONFIG.logoSrc}
                onError={(e) => {
                  e.currentTarget.src = SITE_CONFIG.logoFallbackSrc;
                }}
                alt="UPCHUCK mascot logo"
                width={52}
                height={52}
                loading="lazy"
                className="h-13 w-13 object-contain logo-mark-dark"
              />
              <span className="flex flex-col leading-none">
                <span className="font-display text-2xl font-extrabold tracking-tight">
                  {SITE_CONFIG.brandName}
                </span>
                <span className="font-display text-xs italic text-[#D6CFAF]/75">
                  {SITE_CONFIG.tagline}
                </span>
              </span>
            </a>
            <p className="mt-4 max-w-[320px] text-sm leading-relaxed text-[#CFC8B7]/70">
              Independent smash burger identity crafted around cast-iron sear,
              eight ordered layers, and unapologetic appetite.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-mono-label text-[10px] font-semibold text-[#F4B829]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#DDD6C5]/80">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-[#7ED321]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#build"
                  className="transition-colors hover:text-[#7ED321]"
                >
                  Interactive Build
                </a>
              </li>
            </ul>
          </div>

          {/* Configurable Contact Placeholders */}
          <div>
            <h3 className="font-mono-label text-[10px] font-semibold text-[#F4B829]">
              Contact (Placeholders)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#CFC8B7]/75">
              <li>{SITE_CONFIG.contactPlaceholders.address}</li>
              <li>{SITE_CONFIG.contactPlaceholders.phone}</li>
              <li>{SITE_CONFIG.contactPlaceholders.email}</li>
              <li className="text-xs text-[#CFC8B7]/55">
                {SITE_CONFIG.contactPlaceholders.hours}
              </li>
            </ul>
          </div>

          {/* Configurable Social Placeholders */}
          <div>
            <h3 className="font-mono-label text-[10px] font-semibold text-[#F4B829]">
              Social (Configurable)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#CFC8B7]/75">
              {SITE_CONFIG.socialLinks.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    className="transition-colors hover:text-[#7ED321]"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#FBF7EE]/10 pt-6 text-xs text-[#CFC8B7]/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} UPCHUCK. All rights reserved.</p>
          <p>Replace placeholder contact &amp; social details in src/data/siteConfig.ts prior to launch.</p>
        </div>
      </div>
    </footer>
  );
}
