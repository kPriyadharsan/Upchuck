export interface HeroSliceSpec {
  id: string;
  index: number;
  indexLabel: string;
  name: string;
  note: string;
  src: string;
  /** Exact bounding box inside hero-burger.webp (804 x 737) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 3D interior cap drawn strictly behind the front slice as layers separate */
  capSrc: string;
  capX: number;
  capY: number;
  capW: number;
  capH: number;
  /** Exploded vertical shift in hero-height units (negative = up, positive = down) */
  explodedDy: number;
  /** Subtle alternating lateral shift in hero-width units */
  explodedDx: number;
  /** Subtle editorial tilt in radians at full split */
  explodedTilt: number;
  /** Monotonic unwrap/rewrap stagger delay (0..0.21) */
  splitDelay: number;
  /** Pointer parallax multiplier */
  depth: number;
  /** Critically damped follow speed (1/s) — NO bounce */
  softRate: number;
  /** Normalized vertical center of visible front slice relative to hero height (-0.5..0.5) */
  anchorNormY: number;
  /** Normalized outer edge X for desktop leader line dot relative to hero width (-0.5..0.5) */
  anchorNormX: number;
  labelSide: 'left' | 'right';
  accentColor: string;
}

export const HERO_BASE_WIDTH = 804;
export const HERO_BASE_HEIGHT = 737;

/**
 * Pixel-exact 8-layer decomposition of hero-burger.webp (0 opaque pixel diff when stacked).
 * Single source of truth across Hero, Split, Re-wrap, Hover, and Served Plate — ZERO swap,
 * ZERO second burger style, ZERO fade morphing between different photos.
 */
export const HERO_SLICES: readonly HeroSliceSpec[] = [
  {
    id: 'top-bun',
    index: 0,
    indexLabel: '01',
    name: 'Top bun',
    note: 'Sesame brioche crown, butter-toasted golden',
    src: '/images/hero-slice-01-top-bun.webp',
    x: 63,
    y: 0,
    w: 693,
    h: 264,
    capSrc: '/images/hero-cap-01-top-bun.webp',
    capX: 72,
    capY: 214,
    capW: 672,
    capH: 54,
    explodedDy: -0.52,
    explodedDx: 0.008,
    explodedTilt: -0.022,
    splitDelay: 0.0,
    depth: 1.28,
    softRate: 7.8,
    anchorNormY: -0.321,
    anchorNormX: 0.44,
    labelSide: 'right',
    accentColor: '#C86418',
  },
  {
    id: 'lettuce',
    index: 1,
    indexLabel: '02',
    name: 'Lettuce',
    note: 'Crisp ruffled butter leaf, chilled bright',
    src: '/images/hero-slice-02-lettuce.webp',
    x: 0,
    y: 221,
    w: 804,
    h: 135,
    capSrc: '/images/hero-cap-02-lettuce.webp',
    capX: 15,
    capY: 201,
    capW: 774,
    capH: 124,
    explodedDy: -0.34,
    explodedDx: -0.012,
    explodedTilt: 0.016,
    splitDelay: 0.03,
    depth: 1.06,
    softRate: 9.0,
    anchorNormY: -0.109,
    anchorNormX: -0.5,
    labelSide: 'left',
    accentColor: '#4D9614',
  },
  {
    id: 'tomato',
    index: 2,
    indexLabel: '03',
    name: 'Tomato',
    note: 'Thick-cut ripe vine slices, flaky sea salt',
    src: '/images/hero-slice-03-tomato.webp',
    x: 54,
    y: 252,
    w: 698,
    h: 151,
    capSrc: '/images/hero-cap-03-tomato.webp',
    capX: 64,
    capY: 250,
    capW: 683,
    capH: 124,
    explodedDy: -0.19,
    explodedDx: 0.012,
    explodedTilt: -0.018,
    splitDelay: 0.06,
    depth: 0.9,
    softRate: 7.4,
    anchorNormY: -0.055,
    anchorNormX: 0.44,
    labelSide: 'right',
    accentColor: '#C72F22',
  },
  {
    id: 'onion',
    index: 3,
    indexLabel: '04',
    name: 'Onion',
    note: 'Crisp purple-red rings, shaved to order',
    src: '/images/hero-slice-04-onion.webp',
    x: 68,
    y: 371,
    w: 681,
    h: 63,
    capSrc: '/images/hero-cap-04-onion.webp',
    capX: 106,
    capY: 352,
    capW: 615,
    capH: 79,
    explodedDy: -0.05,
    explodedDx: -0.01,
    explodedTilt: 0.014,
    splitDelay: 0.09,
    depth: 0.78,
    softRate: 8.6,
    anchorNormY: 0.045,
    anchorNormX: -0.43,
    labelSide: 'left',
    accentColor: '#8E2163',
  },
  {
    id: 'cheese',
    index: 4,
    indexLabel: '05',
    name: 'Cheese',
    note: 'Aged golden cheddar, melted dome drape',
    src: '/images/hero-slice-05-cheese.webp',
    x: 47,
    y: 402,
    w: 708,
    h: 179,
    capSrc: '/images/hero-cap-05-cheese.webp',
    capX: 57,
    capY: 385,
    capW: 688,
    capH: 87,
    explodedDy: 0.07,
    explodedDx: 0.01,
    explodedTilt: -0.015,
    splitDelay: 0.12,
    depth: 0.65,
    softRate: 6.4,
    anchorNormY: 0.124,
    anchorNormX: 0.44,
    labelSide: 'right',
    accentColor: '#D6900A',
  },
  {
    id: 'beef-patty',
    index: 5,
    indexLabel: '06',
    name: 'Beef patty',
    note: 'Cast-iron smashed crust, lacy charred edge',
    src: '/images/hero-slice-06-patty.webp',
    x: 26,
    y: 410,
    w: 764,
    h: 198,
    capSrc: '/images/hero-cap-06-patty.webp',
    capX: 32,
    capY: 429,
    capW: 744,
    capH: 158,
    explodedDy: 0.22,
    explodedDx: -0.008,
    explodedTilt: 0.011,
    splitDelay: 0.15,
    depth: 0.5,
    softRate: 6.6,
    anchorNormY: 0.199,
    anchorNormX: -0.48,
    labelSide: 'left',
    accentColor: '#6D341E',
  },
  {
    id: 'signature-sauce',
    index: 6,
    indexLabel: '07',
    name: 'Signature sauce',
    note: 'Creamy smoky Upchuck blend, speckled fresh',
    src: '/images/hero-slice-07-sauce.webp',
    x: 50,
    y: 555,
    w: 714,
    h: 115,
    capSrc: '/images/hero-cap-07-sauce.webp',
    capX: 59,
    capY: 537,
    capW: 688,
    capH: 90,
    explodedDy: 0.36,
    explodedDx: 0.008,
    explodedTilt: -0.012,
    splitDelay: 0.18,
    depth: 0.36,
    softRate: 7.2,
    anchorNormY: 0.322,
    anchorNormX: 0.45,
    labelSide: 'right',
    accentColor: '#C45B1A',
  },
  {
    id: 'bottom-bun',
    index: 7,
    indexLabel: '08',
    name: 'Bottom bun',
    note: 'Griddled brioche heel, built to hold',
    src: '/images/hero-slice-08-bottom-bun.webp',
    x: 52,
    y: 580,
    w: 712,
    h: 157,
    capSrc: '/images/hero-cap-08-bottom-bun.webp',
    capX: 56,
    capY: 560,
    capW: 696,
    capH: 108,
    explodedDy: 0.52,
    explodedDx: -0.004,
    explodedTilt: 0.008,
    splitDelay: 0.04,
    depth: 0.22,
    softRate: 7.6,
    anchorNormY: 0.409,
    anchorNormX: -0.45,
    labelSide: 'left',
    accentColor: '#BC621C',
  },
];
