export interface BurgerLayerSpec {
  id: string;
  indexLabel: string;
  name: string;
  note: string;
  src: string;
  labelSide: 'left' | 'right';
  /** Relative width compared to the burger base unit (lush bold proportions) */
  widthRatio: number;
  /** Tightly stacked vertical offset (normalized units relative to stack base width) */
  stackedOffsetY: number;
  /** Lush exploded vertical spread (normalized units relative to stack base width) */
  explodedOffsetY: number;
  /** Organic alternating horizontal drift so the stack is NOT a rigid straight line */
  explodedOffsetX: number;
  /** Alternating playful 3D tilt in radians at full separation */
  explodedTilt: number;
  /** Staggered split delay inside explode window (0..0.28) */
  splitDelay: number;
  /** Pointer parallax multiplier (front/top layers float further) */
  depth: number;
  /** Z draw order (higher renders on top) */
  zIndex: number;
  /** Anchor X fraction inside rendered layer width for label leader dot (-0.5..0.5) */
  anchorX: number;
  /** Vertical offset inside rendered layer for leader anchor (-0.5..0.5) */
  anchorY: number;
  accentColor: string;
}

/**
 * Exact 8-layer burger anatomy (top to bottom):
 * Top bun, Lettuce, Tomato, Cheese, Onion, Beef patty, Signature sauce, Bottom bun.
 * Features bigger editorial scale, organic alternating tilts, slight lateral sway,
 * and weighted staggered timing to mimic real photographic studio separation.
 */
export const BURGER_LAYERS: readonly BurgerLayerSpec[] = [
  {
    id: 'top-bun',
    indexLabel: '01',
    name: 'Top bun',
    note: 'Sesame brioche crown, butter-toasted golden',
    src: '/images/layer-01-top-bun.webp',
    labelSide: 'right',
    widthRatio: 1.0,
    stackedOffsetY: -0.255,
    explodedOffsetY: -0.84,
    explodedOffsetX: 0.014,
    explodedTilt: -0.052,
    splitDelay: 0.0,
    depth: 1.38,
    zIndex: 8,
    anchorX: 0.43,
    anchorY: 0.06,
    accentColor: '#E66E19',
  },
  {
    id: 'lettuce',
    indexLabel: '02',
    name: 'Lettuce',
    note: 'Crisp ruffled butter leaf, chilled bright',
    src: '/images/layer-02-lettuce.webp',
    labelSide: 'left',
    widthRatio: 1.12,
    stackedOffsetY: -0.142,
    explodedOffsetY: -0.56,
    explodedOffsetX: -0.028,
    explodedTilt: 0.038,
    splitDelay: 0.045,
    depth: 1.1,
    zIndex: 7,
    anchorX: -0.45,
    anchorY: 0.02,
    accentColor: '#5BA316',
  },
  {
    id: 'tomato',
    indexLabel: '03',
    name: 'Tomato',
    note: 'Thick-cut ripe vine slices, flaky sea salt',
    src: '/images/layer-03-tomato.webp',
    labelSide: 'right',
    widthRatio: 1.02,
    stackedOffsetY: -0.068,
    explodedOffsetY: -0.32,
    explodedOffsetX: 0.024,
    explodedTilt: -0.054,
    splitDelay: 0.09,
    depth: 0.94,
    zIndex: 6,
    anchorX: 0.44,
    anchorY: 0.0,
    accentColor: '#D1382B',
  },
  {
    id: 'cheese',
    indexLabel: '04',
    name: 'Cheese',
    note: 'Aged golden cheddar, dome-melted drape',
    src: '/images/layer-04-cheese.webp',
    labelSide: 'left',
    widthRatio: 1.03,
    stackedOffsetY: 0.044,
    explodedOffsetY: -0.08,
    explodedOffsetX: -0.019,
    explodedTilt: 0.035,
    splitDelay: 0.14,
    depth: 0.78,
    zIndex: 5,
    anchorX: -0.43,
    anchorY: -0.05,
    accentColor: '#D99A0D',
  },
  {
    id: 'onion',
    indexLabel: '05',
    name: 'Onion',
    note: 'Crisp purple-red rings, shaved to order',
    src: '/images/layer-05-onion.webp',
    labelSide: 'right',
    widthRatio: 0.99,
    stackedOffsetY: 0.01,
    explodedOffsetY: 0.16,
    explodedOffsetX: 0.028,
    explodedTilt: -0.042,
    splitDelay: 0.18,
    depth: 0.65,
    zIndex: 4,
    anchorX: 0.44,
    anchorY: 0.02,
    accentColor: '#9E2A6E',
  },
  {
    id: 'beef-patty',
    indexLabel: '06',
    name: 'Beef patty',
    note: 'Cast-iron smashed crust, lacy charred edge',
    src: '/images/layer-06-patty.webp',
    labelSide: 'left',
    widthRatio: 1.05,
    stackedOffsetY: 0.125,
    explodedOffsetY: 0.39,
    explodedOffsetX: -0.016,
    explodedTilt: 0.026,
    splitDelay: 0.22,
    depth: 0.5,
    zIndex: 3,
    anchorX: -0.45,
    anchorY: 0.0,
    accentColor: '#7A3E24',
  },
  {
    id: 'signature-sauce',
    indexLabel: '07',
    name: 'Signature sauce',
    note: 'Creamy smoky Upchuck blend, speckled fresh',
    src: '/images/layer-07-sauce.webp',
    labelSide: 'right',
    widthRatio: 0.92,
    stackedOffsetY: 0.205,
    explodedOffsetY: 0.62,
    explodedOffsetX: 0.02,
    explodedTilt: -0.034,
    splitDelay: 0.26,
    depth: 0.36,
    zIndex: 2,
    anchorX: 0.42,
    anchorY: 0.0,
    accentColor: '#C96320',
  },
  {
    id: 'bottom-bun',
    indexLabel: '08',
    name: 'Bottom bun',
    note: 'Griddled brioche heel, built to hold',
    src: '/images/layer-08-bottom-bun.webp',
    labelSide: 'left',
    widthRatio: 0.98,
    stackedOffsetY: 0.265,
    explodedOffsetY: 0.84,
    explodedOffsetX: -0.008,
    explodedTilt: 0.014,
    splitDelay: 0.05,
    depth: 0.22,
    zIndex: 1,
    anchorX: -0.43,
    anchorY: 0.0,
    accentColor: '#C66A20',
  },
];
