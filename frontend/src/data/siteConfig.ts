export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
}

export const NAV_LINKS: readonly NavLinkItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'menu', label: 'Menu', href: '#menu' },
  { id: 'story', label: 'Our Story', href: '#story' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export const SITE_CONFIG = {
  brandName: 'UPCHUCK',
  tagline: 'monster smash co.',
  logoSrc: '/images/upchuck-logo.webp',
  logoFallbackSrc: '/images/upchuck-logo.png',
  heroBurgerSrc: '/images/hero-burger.webp',
  servedBoardSrc: '/images/board-empty-perfect.webp',
  servedBoardFullSrc: '/images/board-full-real.webp',
  storyImageSrc: '/images/story-smash.webp',
  showcaseImageSrc: '/images/showcase-macro.webp',
  marqueeWords: ['Smashed', 'Stacked', 'Melted', 'Served', 'Loud'],
  contactPlaceholders: {
    address: 'Location TBA — Flagship kitchen address placeholder',
    phone: 'Phone TBA — Add contact number in siteConfig.ts',
    email: 'hello@upchuck-brand.example',
    hours: 'Hours TBA — Configure service hours before launch',
  },
  socialLinks: [
    { label: 'Instagram (configure URL)', href: '#contact' },
    { label: 'TikTok (configure URL)', href: '#contact' },
    { label: 'X / Twitter (configure URL)', href: '#contact' },
  ],
  storyMetrics: [
    { value: '08', label: 'Ordered layers in every build' },
    { value: '475°', label: 'Cast-iron sear for lacy crust' },
    { value: '00', label: 'Shortcuts or frozen patties' },
  ],
  showcaseHighlights: [
    {
      number: '01',
      title: 'Lacy Iron Sear',
      detail: 'Pressed thin on screaming-hot seasoned steel so every edge caramelizes crisp.',
    },
    {
      number: '02',
      title: 'Crown-to-Heel Balance',
      detail: 'Acidic vine tomato, cold butter leaf, and sharp onion cut right through rich cheddar.',
    },
    {
      number: '03',
      title: 'House Upchuck Sauce',
      detail: 'Tangy, smoky, black-pepper speckled drizzle blended fresh for every service.',
    },
  ],
} as const;
