export interface BurgerLayerSpec {
  id: string;
  indexLabel: string;
  name: string;
  note: string;
  src: string;
  labelSide: 'left' | 'right';
  /** Relative width compared to the burger base unit */
  widthRatio: number;
  /** Tightly stacked vertical offset (every layer visibly peeks cleanly!) */
  stackedOffsetY: number;
  /** Clean zero-overlap exploded vertical offset matching burger_video.mp4 */
  explodedOffsetY: number;
  /** Subtle alternating lateral offset so the stack feels photographic, not rigid */
  explodedOffsetX: number;
  /** Gentle organic editorial tilt in radians at full separation */
  explodedTilt: number;
  /** Monotonic unwrap/rewrap stagger delay (0..0.24) */
  splitDelay: number;
  /** Pointer parallax multiplier (front/top layers drift further) */
  depth: number;
  /** Smooth critically damped follow speed (1/s) — NO bounce */
  softRate: number;
  /** Z draw order (higher renders in front/on top) */
  zIndex: number;
  /** Anchor X fraction inside rendered layer width for label leader dot (-0.5..0.5) */
  anchorX: number;
  /** Vertical anchor fraction inside rendered layer for leader (-0.5..0.5) */
  anchorY: number;
  accentColor: string;
}

/**
 * Exact 8-layer physical burger anatomy matching hero, video, and final walnut plate:
 *   01 Top bun -> 02 Lettuce -> 03 Tomato -> 04 Onion -> 05 Cheese -> 06 Beef patty -> 07 Signature sauce -> 08 Bottom bun
 *
 * All layers stay in strict physical order during unwrap and re-wrap so NO two
 * layers ever collide, ghost, or cross-fade over each other.
 */
export const BURGER_LAYERS: readonly BurgerLayerSpec[] = [
  {
    id: 'top-bun',
    indexLabel: '01',
    name: 'Top bun',
    note: 'Sesame brioche crown, butter-toasted golden',
    src: '/images/layer-01-top-bun.webp',
    labelSide: 'right',
    widthRatio: 0.96,
    stackedOffsetY: -0.288,
    explodedOffsetY: -0.855,
    explodedOffsetX: 0.008,
    explodedTilt: -0.026,
    splitDelay: 0.0,
    depth: 1.32,
    softRate: 7.5,
    zIndex: 8,
    anchorX: 0.44,
    anchorY: 0.06,
    accentColor: '#C86418',
  },
  {
    id: 'lettuce',
    indexLabel: '02',
    name: 'Lettuce',
    note: 'Crisp ruffled butter leaf, chilled bright',
    src: '/images/layer-02-lettuce.webp',
    labelSide: 'left',
    widthRatio: 1.09,
    stackedOffsetY: -0.143,
    explodedOffsetY: -0.56,
    explodedOffsetX: -0.015,
    explodedTilt: 0.018,
    splitDelay: 0.035,
    depth: 1.08,
    softRate: 9.2,
    zIndex: 7,
    anchorX: -0.45,
    anchorY: 0.02,
    accentColor: '#4D9614',
  },
  {
    id: 'tomato',
    indexLabel: '03',
    name: 'Tomato',
    note: 'Thick-cut ripe vine slices, flaky sea salt',
    src: '/images/layer-03-tomato.webp',
    labelSide: 'right',
    widthRatio: 1.01,
    stackedOffsetY: -0.072,
    explodedOffsetY: -0.325,
    explodedOffsetX: 0.014,
    explodedTilt: -0.022,
    splitDelay: 0.07,
    depth: 0.92,
    softRate: 7.0,
    zIndex: 6,
    anchorX: 0.44,
    anchorY: 0.0,
    accentColor: '#C72F22',
  },
  {
    id: 'onion',
    indexLabel: '04',
    name: 'Onion',
    note: 'Crisp purple-red rings, shaved to order',
    src: '/images/layer-05-onion.webp',
    labelSide: 'left',
    widthRatio: 0.96,
    stackedOffsetY: 0.012,
    explodedOffsetY: -0.115,
    explodedOffsetX: -0.012,
    explodedTilt: 0.015,
    splitDelay: 0.105,
    depth: 0.78,
    softRate: 8.6,
    zIndex: 5,
    anchorX: -0.44,
    anchorY: 0.02,
    accentColor: '#8E2163',
  },
  {
    id: 'cheese',
    indexLabel: '05',
    name: 'Cheese',
    note: 'Aged golden cheddar, melted dome drape',
    src: '/images/layer-04-cheese.webp',
    labelSide: 'right',
    widthRatio: 1.02,
    stackedOffsetY: 0.074,
    explodedOffsetY: 0.095,
    explodedOffsetX: 0.01,
    explodedTilt: -0.016,
    splitDelay: 0.14,
    depth: 0.66,
    softRate: 5.8,
    zIndex: 4,
    anchorX: 0.43,
    anchorY: -0.04,
    accentColor: '#D6900A',
  },
  {
    id: 'beef-patty',
    indexLabel: '06',
    name: 'Beef patty',
    note: 'Cast-iron smashed crust, lacy charred edge',
    src: '/images/layer-06-patty.webp',
    labelSide: 'left',
    widthRatio: 1.04,
    stackedOffsetY: 0.125,
    explodedOffsetY: 0.37,
    explodedOffsetX: -0.008,
    explodedTilt: 0.012,
    splitDelay: 0.175,
    depth: 0.5,
    softRate: 6.2,
    zIndex: 3,
    anchorX: -0.45,
    anchorY: 0.0,
    accentColor: '#6D341E',
  },
  {
    id: 'signature-sauce',
    indexLabel: '07',
    name: 'Signature sauce',
    note: 'Creamy smoky Upchuck blend, speckled fresh',
    src: '/images/layer-07-sauce.webp',
    labelSide: 'right',
    widthRatio: 0.92,
    stackedOffsetY: 0.214,
    explodedOffsetY: 0.6,
    explodedOffsetX: 0.008,
    explodedTilt: -0.014,
    splitDelay: 0.21,
    depth: 0.36,
    softRate: 6.8,
    zIndex: 2,
    anchorX: 0.42,
    anchorY: 0.0,
    accentColor: '#C45B1A',
  },
  {
    id: 'bottom-bun',
    indexLabel: '08',
    name: 'Bottom bun',
    note: 'Griddled brioche heel, built to hold',
    src: '/images/layer-08-bottom-bun.webp',
    labelSide: 'left',
    widthRatio: 0.95,
    stackedOffsetY: 0.27,
    explodedOffsetY: 0.825,
    explodedOffsetX: -0.004,
    explodedTilt: 0.008,
    splitDelay: 0.04,
    depth: 0.22,
    softRate: 7.4,
    zIndex: 1,
    anchorX: -0.43,
    anchorY: 0.0,
    accentColor: '#BC621C',
  },
];
