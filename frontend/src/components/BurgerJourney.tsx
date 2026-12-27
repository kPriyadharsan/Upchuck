import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { BURGER_LAYERS } from '../data/burgerLayers';
import { SITE_CONFIG } from '../data/siteConfig';
import { useMagnetic } from '../hooks/useMagnetic';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

type StagePhase = 'build' | 'stack' | 'plating' | 'serve';

interface Particle {
  angle: number;
  radius: number;
  yBias: number;
  size: number;
  rotation: number;
  kind: 'sesame' | 'pepper' | 'herb' | 'salt';
  speed: number;
  depth: number;
}

/** Real damped spring-mass state for each ingredient layer (soft bread, crisp leaf, heavy patty!) */
interface LayerPhysicsState {
  y: number;
  vy: number;
  x: number;
  vx: number;
  rot: number;
  vrot: number;
  squash: number; // + = wider/flatter soft compression, - = vertical stretch
  vsquash: number;
}

interface MaterialFeel {
  stiffness: number;
  damping: number;
  squashGain: number;
  rotGain: number;
}

const LAYER_MATERIALS: readonly MaterialFeel[] = [
  // 01 Top bun — pillowy soft brioche dome
  { stiffness: 138, damping: 12.2, squashGain: 1.45, rotGain: 1.0 },
  // 02 Lettuce — light crisp ruffled butter leaf with playful flutter
  { stiffness: 205, damping: 11.4, squashGain: 1.25, rotGain: 1.55 },
  // 03 Tomato — juicy heavy vine slices
  { stiffness: 158, damping: 14.5, squashGain: 0.72, rotGain: 1.15 },
  // 04 Cheese — thick warm melted cheddar (viscous gooey lag!)
  { stiffness: 112, damping: 15.2, squashGain: 1.15, rotGain: 0.9 },
  // 05 Onion — crisp light shaved rings
  { stiffness: 222, damping: 13.0, squashGain: 0.8, rotGain: 1.35 },
  // 06 Beef patty — heavy cast-iron seared smash (solid mass!)
  { stiffness: 132, damping: 16.5, squashGain: 0.42, rotGain: 0.65 },
  // 07 Signature sauce — creamy glossy pillow cushion
  { stiffness: 148, damping: 13.0, squashGain: 1.3, rotGain: 0.95 },
  // 08 Bottom bun — soft toasted brioche heel supporting the stack
  { stiffness: 148, damping: 12.6, squashGain: 1.5, rotGain: 0.75 },
];

const PARTICLES: Particle[] = Array.from({ length: 56 }, (_, idx) => {
  const s1 = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(idx * 93.9898 + 19.133) * 19283.1234;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(idx * 41.321 + 5.77) * 28172.44;
  const r3 = s3 - Math.floor(s3);
  const kinds: Particle['kind'][] = [
    'sesame',
    'pepper',
    'salt',
    'sesame',
    'herb',
    'pepper',
  ];
  return {
    angle: r1 * Math.PI * 2,
    radius: 0.36 + r2 * 0.25,
    yBias: (r3 - 0.5) * 2.02,
    size: 1.9 + r1 * 3.5,
    rotation: r2 * Math.PI,
    kind: kinds[idx % kinds.length],
    speed: 0.55 + r3 * 0.95,
    depth: 0.4 + r2 * 1.1,
  };
});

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

// Measured directly from empty-board-plate.webp (1180 x 620)
const PLATE_BURGER_CENTER_X = 0.488;
const PLATE_BURGER_SEAT_Y = 0.688;
const PLATE_BURGER_WIDTH_RATIO = 0.405;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * STRICTLY SEPARATED non-overlapping scroll timeline (matches stackd-burger exactly!):
 *   0.00 -> 0.06 : Single burger resting proud on cream
 *   0.06 -> 0.40 : Bigger tilted 8-layer staggered split with real spring physics
 *   0.40 -> 0.54 : Peak exploded hold (interactive layer hover/nudge!)
 *   0.54 -> 0.71 : Weighted bottom-up reassembly (layers kiss & squish!)
 *   0.71 -> 0.84 : EMPTY plate rises up from bottom while burger hovers HIGH above bare wood!
 *   0.85 -> 0.96 : Burger DROPS cleanly straight down onto the bare walnut wood + soft bun bounce!
 *   0.96 -> 1.00 : Served hold with Order Now / Explore Menu!
 */
function computeLayerExplodeTarget(p: number, delay: number): number {
  const splitStart = 0.06 + delay * 0.4;
  const splitDur = 0.25;
  const reassembleStart = 0.54 + (0.26 - delay) * 0.28;
  const reassembleDur = 0.14;

  if (p < splitStart) return 0;
  if (p < splitStart + splitDur) {
    return easeInOutCubic(clamp01((p - splitStart) / splitDur));
  }
  if (p < reassembleStart) return 1;
  if (p < reassembleStart + reassembleDur) {
    return 1 - easeInOutCubic(clamp01((p - reassembleStart) / reassembleDur));
  }
  return 0;
}

function computeOverallExplode(p: number): number {
  if (p < 0.06) return 0;
  if (p < 0.4) return easeInOutCubic(clamp01((p - 0.06) / 0.34));
  if (p < 0.54) return 1;
  if (p < 0.72) return 1 - easeInOutCubic(clamp01((p - 0.54) / 0.18));
  return 0;
}

function computePlateRise(p: number): number {
  if (p < 0.72) return 0;
  if (p > 0.84) return 1;
  return easeOutCubic(clamp01((p - 0.72) / 0.12));
}

function computeBurgerDrop(p: number): number {
  if (p < 0.855) return 0;
  if (p > 0.965) return 1;
  return easeInOutCubic(clamp01((p - 0.855) / 0.11));
}

function computeLayerLabelAlpha(p: number, delay: number): number {
  const fadeInStart = 0.26 + delay * 0.38;
  const fadeInDur = 0.07;
  const fadeOutStart = 0.52;
  const fadeOutDur = 0.06;

  if (p < fadeInStart) return 0;
  if (p < fadeInStart + fadeInDur) {
    return easeOutCubic((p - fadeInStart) / fadeInDur);
  }
  if (p < fadeOutStart) return 1;
  if (p < fadeOutStart + fadeOutDur) {
    return 1 - easeOutCubic((p - fadeOutStart) / fadeOutDur);
  }
  return 0;
}

function computePhase(p: number): StagePhase {
  if (p < 0.54) return 'build';
  if (p < 0.72) return 'stack';
  if (p < 0.86) return 'plating';
  return 'serve';
}

interface JourneyGeometry {
  heroCenterX: number;
  heroCenterY: number;
  heroW: number;
  buildDocTop: number;
  buildPinEnd: number;
  pinnedBuildCenterX: number;
  pinnedBuildCenterY: number;
  buildAreaW: number;
  buildAreaH: number;
  buildAreaLeft: number;
  buildAreaTop: number;
}

interface LoadedAssets {
  layers: (HTMLImageElement | null)[];
  assembled: HTMLImageElement | null;
  board: HTMLImageElement | null;
}

interface BurgerJourneyProps {
  onOpenOrder: () => void;
}

export function BurgerJourney({ onOpenOrder }: BurgerJourneyProps) {
  const reducedMotion = useReducedMotion();
  const primaryMag = useMagnetic<HTMLAnchorElement>(0.2);

  const journeyRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const heroRingWrapRef = useRef<HTMLDivElement | null>(null);
  const heroAnchorRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLAnchorElement | null>(null);

  const buildPinRef = useRef<HTMLElement | null>(null);
  const buildCopyRef = useRef<HTMLDivElement | null>(null);
  const buildAnchorRef = useRef<HTMLDivElement | null>(null);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const statusTextRef = useRef<HTMLSpanElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);

  const progressRef = useRef(0);
  const prevScrollRef = useRef(0);
  const lastTimeRef = useRef(0);
  const pinStartRef = useRef(900);
  const pinEndRef = useRef(4700);
  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0, screenX: -999, screenY: -999, vy: 0 });
  const phaseRef = useRef<StagePhase>('build');
  const layerCountRef = useRef(0);
  const geomRef = useRef<JourneyGeometry | null>(null);

  // Live damped spring-mass state for all 8 layers + whole-burger landing bounce!
  const springsRef = useRef<LayerPhysicsState[]>(
    BURGER_LAYERS.map(() => ({
      y: 0,
      vy: 0,
      x: 0,
      vx: 0,
      rot: 0,
      vrot: 0,
      squash: 0,
      vsquash: 0,
    })),
  );
  const burgerDropSpringRef = useRef({ squash: 0, vsquash: 0 });
  const prevDropTRef = useRef(0);
  const prevLayerRectsRef = useRef<{ x: number; y: number; w: number; h: number }[]>(
    BURGER_LAYERS.map(() => ({ x: 0, y: 0, w: 0, h: 0 })),
  );

  const assetsRef = useRef<LoadedAssets>({
    layers: BURGER_LAYERS.map(() => null),
    assembled: null,
    board: null,
  });

  const [phase, setPhase] = useState<StagePhase>('build');
  const [layerCount, setLayerCount] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [reducedView, setReducedView] = useState<'exploded' | 'stacked' | 'served'>('exploded');
  const [highlightedLayer, setHighlightedLayer] = useState<string | null>(null);

  // Preload all 8 individual layer WebPs + hero assembled burger + EMPTY walnut board plate
  useEffect(() => {
    let cancelled = false;
    let loaded = 0;
    const total = BURGER_LAYERS.length + 2;

    const done = () => {
      loaded += 1;
      if (!cancelled && loaded >= total) {
        setAssetsReady(true);
      }
    };

    BURGER_LAYERS.forEach((layer, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) assetsRef.current.layers[idx] = img;
        done();
      };
      img.onerror = done;
      img.src = layer.src;
    });

    const assembled = new Image();
    assembled.decoding = 'async';
    assembled.onload = () => {
      if (!cancelled) assetsRef.current.assembled = assembled;
      done();
    };
    assembled.onerror = done;
    assembled.src = SITE_CONFIG.heroBurgerSrc;

    const board = new Image();
    board.decoding = 'async';
    board.onload = () => {
      if (!cancelled) assetsRef.current.board = board;
      done();
    };
    board.onerror = done;
    board.src = SITE_CONFIG.servedBoardSrc;

    return () => {
      cancelled = true;
    };
  }, []);

  const measureGeometry = useCallback(() => {
    const heroAnchor = heroAnchorRef.current;
    const buildAnchor = buildAnchorRef.current;
    const buildPin = buildPinRef.current;
    if (!heroAnchor || !buildAnchor || !buildPin) return;

    const sy = window.scrollY;
    const hRect = heroAnchor.getBoundingClientRect();
    const bRect = buildAnchor.getBoundingClientRect();
    const pinRect = buildPin.getBoundingClientRect();

    const isPinnedActive = sy >= pinStartRef.current - 2 && sy <= pinEndRef.current + 2;
    const buildDocTop = isPinnedActive ? pinStartRef.current : pinRect.top + sy;
    const buildOffsetFromPinTop = bRect.top - pinRect.top;

    geomRef.current = {
      heroCenterX: hRect.left + hRect.width / 2,
      heroCenterY: hRect.top + sy + hRect.height / 2,
      heroW: hRect.width,
      buildDocTop,
      buildPinEnd: pinEndRef.current,
      pinnedBuildCenterX: bRect.left + bRect.width / 2,
      pinnedBuildCenterY: buildOffsetFromPinTop + bRect.height / 2,
      buildAreaW: bRect.width,
      buildAreaH: bRect.height,
      buildAreaLeft: bRect.left,
      buildAreaTop: buildOffsetFromPinTop,
    };
  }, []);

  // Core 60fps unified single-burger renderer with real coupled spring-mass physics
  const drawFrame = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!geomRef.current) measureGeometry();
    const g = geomRef.current;
    if (!g) return;

    const rawDt = lastTimeRef.current ? (now - lastTimeRef.current) / 1000 : 1 / 60;
    lastTimeRef.current = now;
    const dt = Math.min(0.032, Math.max(0.004, rawDt));

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sy = window.scrollY;
    const scrollVel = (sy - prevScrollRef.current) / dt;
    prevScrollRef.current = sy;

    const overScroll = Math.max(0, sy - pinEndRef.current);
    if (overScroll > vh * 1.15) {
      wrap.style.visibility = 'hidden';
      return;
    }
    wrap.style.visibility = 'visible';
    wrap.style.transform = `translate3d(0, ${(-overScroll).toFixed(2)}px, 0)`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(vw * dpr);
    const targetH = Math.round(vh * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    const ptr = pointerRef.current;
    ptr.x += (ptr.targetX - ptr.x) * 0.11;
    ptr.y += (ptr.targetY - ptr.y) * 0.11;

    const handoffSpan = Math.max(1, pinStartRef.current);
    const handoffT = clamp01(sy / handoffSpan);
    const handoffEased = easeInOutCubic(handoffT);
    const isDesktop = vw >= 1024;

    if (heroCopyRef.current) {
      heroCopyRef.current.style.opacity = String(clamp01(1 - handoffT * 1.25));
      heroCopyRef.current.style.transform = `translate3d(0, ${(-handoffT * 28).toFixed(1)}px, 0)`;
    }
    if (heroRingWrapRef.current) {
      heroRingWrapRef.current.style.opacity = String(clamp01(1 - handoffT * 1.45));
    }
    if (scrollCueRef.current) {
      scrollCueRef.current.style.opacity = String(clamp01(1 - handoffT * 2.8));
    }
    if (buildCopyRef.current) {
      if (isDesktop) {
        // Subtle fade between "Stacked by hand" and "Your order is up" right as plate arrives
        const pCurr = progressRef.current;
        const swapFade =
          pCurr >= 0.72 && pCurr < 0.82
            ? Math.max(0.18, clamp01(1 - (pCurr - 0.72) / 0.1))
            : pCurr >= 0.82 && pCurr < 0.89
              ? clamp01(0.18 + ((pCurr - 0.82) / 0.07) * 0.82)
              : 1;
        buildCopyRef.current.style.opacity = swapFade.toFixed(3);
        buildCopyRef.current.style.transform = 'none';
      } else {
        const copyAlpha = clamp01((handoffT - 0.55) / 0.38);
        buildCopyRef.current.style.opacity = copyAlpha.toFixed(3);
        buildCopyRef.current.style.transform = `translate3d(0, ${((1 - copyAlpha) * 18).toFixed(1)}px, 0)`;
      }
    }

    const p = progressRef.current;
    const explodeOverall = computeOverallExplode(p);
    const plateRise = computePlateRise(p);
    const dropT = computeBurgerDrop(p);

    // Bigger, bolder hero/build/plate sizing matching the original reference!
    const maxBurgerW = isDesktop
      ? Math.min(g.buildAreaW * 0.62, 505)
      : Math.min(g.buildAreaW * 0.84, 340);
    const maxExplodedSpan = g.buildAreaH * (isDesktop ? 0.92 : 0.88);
    const unit = Math.min(maxBurgerW, maxExplodedSpan / 2.02);

    // Seamless travel arc from Hero anchor into Cream Stage anchor
    const arcLift = -Math.sin(handoffEased * Math.PI) * (isDesktop ? 28 : 16);
    const travelX = lerp(g.heroCenterX, g.pinnedBuildCenterX, handoffEased);
    const travelY = lerp(g.heroCenterY, g.pinnedBuildCenterY, handoffEased) + arcLift;

    // EMPTY walnut board + white chutney/sauce ramekin + golden fries dimensions (NO burger baked in!)
    const boardW = Math.min(g.buildAreaW * 1.02, isDesktop ? 850 : 500);
    const boardAspect = assetsRef.current.board
      ? assetsRef.current.board.naturalHeight / assetsRef.current.board.naturalWidth
      : 620 / 1180;
    const boardH = boardW * boardAspect;
    const boardFinalCenterX = g.pinnedBuildCenterX;
    // Place empty plate comfortably low so the hovering burger has a HUGE unmistakable empty gap above the wood!
    const boardFinalCenterY = g.pinnedBuildCenterY + boardH * (isDesktop ? 0.25 : 0.29);
    const boardRiseOffsetY = (1 - plateRise) * (isDesktop ? 360 : 280);
    const boardCenterY = boardFinalCenterY + boardRiseOffsetY;

    // Exact landing coordinates directly on the bare empty walnut wood between ramekin and fries!
    const boardSeatX = boardFinalCenterX + (PLATE_BURGER_CENTER_X - 0.5) * boardW;
    const boardSeatBottomY =
      boardFinalCenterY - boardH / 2 + PLATE_BURGER_SEAT_Y * boardH;
    const boardBurgerTargetW = boardW * PLATE_BURGER_WIDTH_RATIO;
    const burgerAspect = assetsRef.current.assembled
      ? assetsRef.current.assembled.naturalHeight / assetsRef.current.assembled.naturalWidth
      : 755 / 818;
    const boardBurgerTargetH = boardBurgerTargetW * burgerAspect;
    const boardSeatCenterY = boardSeatBottomY - boardBurgerTargetH * 0.468;

    // BIG dramatic hover gap (~135px on desktop, ~92px on mobile) while empty plate sits visibly bare beneath!
    const highHoverCenterY =
      boardSeatCenterY - (isDesktop ? 138 : 92);

    // Smoothly transition from Cream Stage center -> HIGH hover above empty plate -> drop STRAIGHT DOWN onto wood!
    const hoverBlend = easeInOutCubic(clamp01((p - 0.7) / 0.1));
    const preDropX = lerp(travelX, boardSeatX, hoverBlend);
    const preDropY = lerp(travelY, highHoverCenterY, hoverBlend);
    const preDropW = lerp(lerp(g.heroW, unit * 1.06, handoffEased), boardBurgerTargetW * 1.03, hoverBlend);

    const centerX = lerp(preDropX, boardSeatX, dropT);
    const centerY = lerp(preDropY, boardSeatCenterY, dropT);
    const burgerBaseW = lerp(preDropW, boardBurgerTargetW, dropT);
    const activeUnit = burgerBaseW / 1.06;

    // Trigger soft brioche touchdown cushion impulse when burger contacts empty walnut wood!
    const dropSpring = burgerDropSpringRef.current;
    if (prevDropTRef.current < 0.88 && dropT >= 0.88) {
      dropSpring.vsquash += 1.55;
    }
    if (prevDropTRef.current > 0.85 && dropT <= 0.85) {
      dropSpring.vsquash -= 0.75;
    }
    prevDropTRef.current = dropT;
    const dropAcc = -165 * dropSpring.squash - 12.5 * dropSpring.vsquash;
    dropSpring.vsquash += dropAcc * dt;
    dropSpring.squash += dropSpring.vsquash * dt;

    // 1. Volumetric warm golden studio backlight behind layers on cream
    if (handoffT > 0.35 && plateRise < 0.96) {
      const auraAlpha =
        clamp01((handoffT - 0.35) / 0.5) *
        (1 - plateRise) *
        lerp(0.2, 0.38, explodeOverall);
      const auraR = activeUnit * lerp(0.95, 1.52, explodeOverall);
      const auraGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        auraR * 0.06,
        centerX,
        centerY,
        auraR,
      );
      auraGrad.addColorStop(0, `rgba(244, 184, 41, ${auraAlpha.toFixed(3)})`);
      auraGrad.addColorStop(0.55, `rgba(230, 110, 25, ${(auraAlpha * 0.28).toFixed(3)})`);
      auraGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Grounded elliptical studio shadow beneath burger on cream
    if (plateRise < 0.2) {
      const fadeOut = 1 - clamp01(plateRise / 0.2);
      const darkShadowStrength = lerp(0.56, 0.2, handoffEased);
      const shadowAlpha = fadeOut * lerp(darkShadowStrength, 0.1, explodeOverall);
      const shadowY =
        centerY +
        activeUnit * lerp(0.49, 1.02, explodeOverall) +
        (1 - handoffEased) * 14;
      const shadowRx = activeUnit * lerp(0.58, 0.72, explodeOverall);
      const shadowRy = activeUnit * lerp(0.088, 0.056, explodeOverall);
      const sGrad = ctx.createRadialGradient(
        centerX + ptr.x * 6,
        shadowY,
        shadowRx * 0.08,
        centerX + ptr.x * 6,
        shadowY,
        shadowRx,
      );
      const rgb = handoffEased < 0.5 ? '0, 0, 0' : '28, 22, 14';
      sGrad.addColorStop(0, `rgba(${rgb}, ${shadowAlpha.toFixed(3)})`);
      sGrad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.save();
      ctx.translate(centerX + ptr.x * 6, shadowY);
      ctx.scale(1, shadowRy / shadowRx);
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Organic floating sesame seeds, cracked black pepper, flaky sea salt & herb flecks
    if (explodeOverall > 0.03 && dropT < 0.55) {
      const pAlpha = explodeOverall * (1 - dropT) * 0.88;
      ctx.save();
      for (let i = 0; i < PARTICLES.length; i += 1) {
        const pt = PARTICLES[i];
        const spread = lerp(0.3, 1.0, explodeOverall);
        const px =
          centerX +
          Math.cos(pt.angle) * activeUnit * pt.radius * (1.02 + spread * 0.38) +
          ptr.x * 18 * pt.depth;
        const py =
          centerY +
          pt.yBias * activeUnit * (0.42 + explodeOverall * 0.52) +
          Math.sin(p * Math.PI * 3.5 + i * 1.1) * 7 +
          ptr.y * 11 * pt.depth;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pt.rotation + explodeOverall * pt.speed * 0.8);
        ctx.globalAlpha =
          pAlpha * (pt.kind === 'sesame' ? 0.9 : pt.kind === 'salt' ? 0.72 : 0.65);

        if (pt.kind === 'sesame') {
          ctx.fillStyle = '#E8C587';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 0.95, pt.size * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,248,230,0.65)';
          ctx.beginPath();
          ctx.ellipse(-pt.size * 0.2, -pt.size * 0.12, pt.size * 0.35, pt.size * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'salt') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = 'rgba(180,170,152,0.5)';
          ctx.lineWidth = 0.6;
          const s = pt.size * 0.52;
          ctx.beginPath();
          ctx.rect(-s, -s, s * 2, s * 1.8);
          ctx.fill();
          ctx.stroke();
        } else if (pt.kind === 'herb') {
          ctx.fillStyle = '#5BA316';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 0.62, pt.size * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#2B241D';
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    const assets = assetsRef.current;

    // 4. EMPTY walnut wood board + chutney/sauce ramekin + golden fries rises UP visibly empty!
    if (assets.board && plateRise > 0.01) {
      ctx.save();
      ctx.globalAlpha = plateRise;
      ctx.translate(boardFinalCenterX + ptr.x * 4, boardCenterY + ptr.y * 2);
      ctx.drawImage(assets.board, -boardW / 2, -boardH / 2, boardW, boardH);
      ctx.restore();

      // Real projected landing shadow on bare walnut wood (wide & soft when burger hovers high, tight & deep on touch!)
      const woodShadowY = boardSeatBottomY + boardRiseOffsetY - 4;
      const woodShadowAlpha = lerp(0.24, 0.74, dropT) * plateRise;
      const woodShadowRx = boardBurgerTargetW * lerp(0.56, 0.42, dropT);
      const woodShadowRy = lerp(28, 11, dropT);
      const wsGrad = ctx.createRadialGradient(
        centerX + ptr.x * 4,
        woodShadowY,
        woodShadowRx * 0.08,
        centerX + ptr.x * 4,
        woodShadowY,
        woodShadowRx,
      );
      wsGrad.addColorStop(0, `rgba(18, 9, 3, ${woodShadowAlpha.toFixed(3)})`);
      wsGrad.addColorStop(0.62, `rgba(26, 13, 5, ${(woodShadowAlpha * 0.36).toFixed(3)})`);
      wsGrad.addColorStop(1, 'rgba(26, 13, 5, 0)');
      ctx.save();
      ctx.translate(centerX + ptr.x * 4, woodShadowY);
      ctx.scale(1, woodShadowRy / woodShadowRx);
      ctx.fillStyle = wsGrad;
      ctx.beginPath();
      ctx.arc(0, 0, woodShadowRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Crisp SINGLE burger (exact same burger from Hero -> Build -> Hover -> Landed on empty plate!)
    const splitBlend = clamp01(explodeOverall / 0.1);
    const intactAlpha = 1 - splitBlend;
    const layersAlpha = splitBlend;

    if (assets.assembled && intactAlpha > 0.01) {
      const targetH = burgerBaseW * burgerAspect;
      const tiltAngle =
        ptr.x * lerp(0.055, 0.018, Math.max(handoffEased, dropT)) +
        (1 - handoffEased) * -0.015 * Math.sin(handoffT * Math.PI);
      const arcScale = 1 + Math.sin(handoffT * Math.PI) * 0.04;
      const squashAmt = Math.max(-0.06, Math.min(0.08, dropSpring.squash));
      const scaleX = arcScale * (1 + squashAmt * 0.9);
      const scaleY = arcScale * (1 - squashAmt);

      ctx.save();
      ctx.globalAlpha = intactAlpha;
      ctx.translate(
        centerX + ptr.x * lerp(14, 6, Math.max(handoffEased, dropT)),
        centerY + ptr.y * lerp(10, 3, Math.max(handoffEased, dropT)) + squashAmt * targetH * 0.2,
      );
      ctx.rotate(tiltAngle);
      ctx.scale(scaleX, scaleY);

      if (handoffT < 0.98) {
        ctx.shadowColor = `rgba(0, 0, 0, ${(0.52 * (1 - handoffEased * 0.65)).toFixed(3)})`;
        ctx.shadowBlur = lerp(42, 22, handoffEased);
        ctx.shadowOffsetY = lerp(26, 12, handoffEased);
      } else if (plateRise > 0.1 && dropT < 0.95) {
        // Soft atmospheric depth shadow while hovering high over bare walnut plate
        ctx.shadowColor = `rgba(0, 0, 0, ${(0.22 * (1 - dropT)).toFixed(3)})`;
        ctx.shadowBlur = 24 * (1 - dropT);
        ctx.shadowOffsetY = 16 * (1 - dropT);
      }

      ctx.drawImage(
        assets.assembled,
        -burgerBaseW / 2,
        -targetH / 2,
        burgerBaseW,
        targetH,
      );
      ctx.restore();
    }

    // 6. REAL damped spring-mass simulation + neighbor contact coupling + interactive hover nudge!
    if (layersAlpha > 0.01) {
      const springs = springsRef.current;
      const clampedScrollKick = Math.max(-2200, Math.min(2200, scrollVel)) * 0.00018;

      // Detect direct pointer hover over any separated ingredient layer for playful physical touch!
      let hoveredIdx = -1;
      if (explodeOverall > 0.28 && ptr.screenX >= 0) {
        for (let i = 0; i < BURGER_LAYERS.length; i += 1) {
          const r = prevLayerRectsRef.current[i];
          if (
            ptr.screenX >= r.x - 16 &&
            ptr.screenX <= r.x + r.w + 16 &&
            ptr.screenY >= r.y - 8 &&
            ptr.screenY <= r.y + r.h + 8
          ) {
            hoveredIdx = i;
            break;
          }
        }
      }

      // First pass: integrate each ingredient's own spring-mass toward its scroll target!
      for (let i = 0; i < BURGER_LAYERS.length; i += 1) {
        const spec = BURGER_LAYERS[i];
        const mat = LAYER_MATERIALS[i];
        const st = springs[i];
        const targetExplode = computeLayerExplodeTarget(p, spec.splitDelay);

        // Hover nudge + neighbor ripple!
        let hoverY = 0;
        let hoverX = 0;
        let hoverRot = 0;
        let hoverSquash = 0;
        if (hoveredIdx === i) {
          hoverY = ptr.y * 12;
          hoverX = ptr.x * 16;
          hoverRot = ptr.x * 0.065 * mat.rotGain;
          hoverSquash = 0.055 * mat.squashGain;
        } else if (hoveredIdx >= 0 && Math.abs(hoveredIdx - i) === 1) {
          const dir = i < hoveredIdx ? -1 : 1;
          hoverY = dir * 10;
          hoverRot = -ptr.x * 0.025 * dir;
          hoverSquash = 0.022 * mat.squashGain;
        }

        const targetX = spec.explodedOffsetX * targetExplode * activeUnit + hoverX;
        const targetY =
          lerp(spec.stackedOffsetY, spec.explodedOffsetY, targetExplode) * activeUnit +
          Math.sin(now * 0.0022 + i * 1.05) * 2.8 * targetExplode +
          hoverY;
        const targetRot =
          spec.explodedTilt * targetExplode +
          ptr.x * 0.032 * spec.depth * (0.35 + targetExplode * 0.65) +
          hoverRot;

        // Scroll momentum gives real physical lag (heavier tomato/patty drag behind lighter lettuce/bun!)
        st.vy += clampedScrollKick * (spec.depth - 0.6) * 22 * dt;

        // Damped harmonic integration (semi-implicit Euler)
        const ay = (targetY - st.y) * mat.stiffness - st.vy * mat.damping;
        const ax = (targetX - st.x) * (mat.stiffness * 0.9) - st.vx * mat.damping;
        const arot = (targetRot - st.rot) * (mat.stiffness * 0.85) - st.vrot * (mat.damping * 0.92);

        st.vy += ay * dt;
        st.y += st.vy * dt;
        st.vx += ax * dt;
        st.x += st.vx * dt;
        st.vrot += arot * dt;
        st.rot += st.vrot * dt;

        // Velocity-induced soft squash/stretch (soft bread & ruffled leaf deform subtly!)
        const velSquash = Math.max(-0.045, Math.min(0.055, -st.vy * 0.00018)) * mat.squashGain;
        const targetSq = hoverSquash + velSquash;
        const asq = (targetSq - st.squash) * 195 - st.vsquash * 13.5;
        st.vsquash += asq * dt;
        st.squash += st.vsquash * dt;
      }

      // Second pass: neighbor collision coupling — soft contact compression when ingredients touch!
      for (let i = 0; i < BURGER_LAYERS.length - 1; i += 1) {
        const upper = springs[i];
        const lower = springs[i + 1];
        const gap = lower.y - upper.y;
        const minTouchGap = activeUnit * 0.095;
        if (gap < minTouchGap && explodeOverall < 0.35) {
          const closingVel = Math.max(0, upper.vy - lower.vy);
          const compress = Math.min(0.065, closingVel * 0.00032 + (minTouchGap - gap) * 0.0008);
          upper.vsquash += compress * LAYER_MATERIALS[i].squashGain * 4.2;
          lower.vsquash += compress * LAYER_MATERIALS[i + 1].squashGain * 5.0;
        }
      }

      // Draw all 8 layers bottom-to-top with realistic inter-layer contact shadows!
      const drawOrder = BURGER_LAYERS.map((spec, idx) => ({ spec, idx })).sort(
        (a, b) => a.spec.zIndex - b.spec.zIndex,
      );

      for (const { spec, idx } of drawOrder) {
        const img = assets.layers[idx];
        if (!img || !img.complete || img.naturalWidth === 0) continue;

        const st = springs[idx];
        const targetW = activeUnit * spec.widthRatio;
        const targetH = targetW * (img.naturalHeight / img.naturalWidth);
        const targetExplode = computeLayerExplodeTarget(p, spec.splitDelay);

        const clampedSq = Math.max(-0.075, Math.min(0.095, st.squash));
        const depthScale = 1 + targetExplode * (spec.depth - 0.52) * 0.038;
        const sx = depthScale * (1 + clampedSq * 0.92);
        const sy = depthScale * (1 - clampedSq);

        const lx =
          centerX +
          st.x +
          ptr.x * 20 * spec.depth * (0.28 + targetExplode * 0.72);
        const ly =
          centerY +
          st.y +
          ptr.y * 12 * spec.depth * (0.28 + targetExplode * 0.72);

        prevLayerRectsRef.current[idx] = {
          x: lx - targetW / 2,
          y: ly - targetH / 2,
          w: targetW,
          h: targetH,
        };

        // Ambient contact shadow cast softly onto layer underneath
        if (targetExplode > 0.08 && spec.zIndex > 1) {
          ctx.save();
          const interAlpha = 0.17 * targetExplode * layersAlpha;
          const interRx = targetW * 0.43;
          const interRy = Math.max(5, targetH * 0.15);
          const interY = ly + targetH * 0.36 + 11 * targetExplode;
          const ig = ctx.createRadialGradient(lx, interY, interRx * 0.1, lx, interY, interRx);
          ig.addColorStop(0, `rgba(28, 19, 10, ${interAlpha.toFixed(3)})`);
          ig.addColorStop(1, 'rgba(28, 19, 10, 0)');
          ctx.translate(lx, interY);
          ctx.scale(1, interRy / interRx);
          ctx.fillStyle = ig;
          ctx.beginPath();
          ctx.arc(0, 0, interRx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = layersAlpha;
        ctx.translate(lx, ly);
        ctx.rotate(st.rot);
        ctx.scale(sx, sy);
        if (targetExplode > 0.05) {
          ctx.shadowColor = 'rgba(26, 18, 10, 0.21)';
          ctx.shadowBlur = 20 * targetExplode;
          ctx.shadowOffsetY = 10 * targetExplode;
        }
        ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();

        // Sync floating editorial hairline label right to live physics layer position!
        const labelEl = labelRefs.current[idx];
        if (labelEl) {
          const labelAlpha = computeLayerLabelAlpha(p, spec.splitDelay);
          if (isDesktop && labelAlpha > 0.01 && handoffT > 0.92) {
            const localX = lx - g.buildAreaLeft;
            const localY = ly - g.buildAreaTop + targetH * spec.anchorY;
            const anchorX = localX + targetW * spec.anchorX;
            const gap = 30;
            const finalX =
              spec.labelSide === 'right'
                ? Math.min(g.buildAreaW - 8, anchorX + gap)
                : Math.max(8, anchorX - gap);
            const slide = (1 - labelAlpha) * (spec.labelSide === 'right' ? 14 : -14);
            labelEl.style.opacity = labelAlpha.toFixed(3);
            labelEl.style.transform = `translate3d(${(finalX + slide).toFixed(1)}px, ${localY.toFixed(1)}px, 0) translate(${spec.labelSide === 'right' ? '0%' : '-100%'}, -50%)`;
          } else {
            labelEl.style.opacity = '0';
          }
        }
      }
    } else {
      labelRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0';
      });
    }

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamp01(p).toFixed(4)})`;
    }
    if (statusTextRef.current) {
      const label =
        p < 0.54
          ? `LAYER ${String(Math.round(clamp01(explodeOverall) * 8)).padStart(2, '0')} / 08`
          : p < 0.72
            ? 'STACKING'
            : p < 0.95
              ? 'PLATING'
              : 'SERVED';
      statusTextRef.current.textContent = label;
    }
  }, [measureGeometry]);

  // GSAP ScrollTrigger pinned choreography + continuous 60fps spring-physics rAF loop
  useEffect(() => {
    if (reducedMotion) return;

    const journey = journeyRef.current;
    const buildPin = buildPinRef.current;
    if (!journey || !buildPin) return;

    const updateBounds = () => {
      geomRef.current = null;
      measureGeometry();
    };

    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 30,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform',
      });

      const st = ScrollTrigger.create({
        trigger: buildPin,
        start: 'top top',
        // Longer, lusher scroll budget so every phase (split -> hold -> stack -> empty plate -> drop!) breathes!
        end: () => (window.innerWidth >= 1024 ? '+=4200' : '+=3000'),
        pin: true,
        scrub: 0.45,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          pinStartRef.current = self.start;
          pinEndRef.current = self.end;
          updateBounds();
        },
        onUpdate: (self) => {
          pinStartRef.current = self.start;
          pinEndRef.current = self.end;
          const p = self.progress;
          progressRef.current = p;

          const nextPhase = computePhase(p);
          if (nextPhase !== phaseRef.current) {
            phaseRef.current = nextPhase;
            setPhase(nextPhase);
          }

          const nextCount = Math.round(computeOverallExplode(p) * 8);
          if (nextCount !== layerCountRef.current) {
            layerCountRef.current = nextCount;
            setLayerCount(nextCount);
          }
        },
      });

      pinStartRef.current = st.start;
      pinEndRef.current = st.end;
      updateBounds();
    }, journey);

    let rafId = 0;
    const loop = (now: number) => {
      drawFrame(now);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const onResize = () => {
      ScrollTrigger.refresh();
      updateBounds();
      drawFrame(performance.now());
    };
    window.addEventListener('resize', onResize, { passive: true });
    document.fonts?.ready.then(onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ctx.revert();
    };
  }, [drawFrame, measureGeometry, reducedMotion]);

  useEffect(() => {
    if (assetsReady && !reducedMotion) {
      geomRef.current = null;
      measureGeometry();
      drawFrame(performance.now());
    }
  }, [assetsReady, drawFrame, measureGeometry, reducedMotion]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
    pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
    pointerRef.current.screenX = event.clientX;
    pointerRef.current.screenY = event.clientY;
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
    pointerRef.current.screenX = -999;
    pointerRef.current.screenY = -999;
  };

  // Accessible reduced-motion fallback
  if (reducedMotion) {
    return (
      <div>
        <section
          id="home"
          data-nav-theme="dark"
          className="relative z-20 overflow-hidden rounded-b-[28px] bg-[#0F120D] text-[#FBF7EE] surface-grain sm:rounded-b-[42px]"
        >
          <div className="mx-auto grid min-h-[100svh] max-w-[1380px] items-center gap-8 px-5 pb-20 pt-28 sm:px-8 lg:grid-cols-[1.02fr_1fr]">
            <div>
              <p className="font-mono-label text-[11px] font-semibold text-[#F4B829]">
                01 — The Monster Smash
              </p>
              <h1 className="font-display mt-4 text-[clamp(3.35rem,7.8vw,6.8rem)] font-black leading-[0.88] tracking-[-0.03em]">
                <span className="block">BUILT</span>
                <span className="block">TO BE</span>
                <span className="block text-[#F4B829]">DEVOURED.</span>
              </h1>
              <p className="mt-6 max-w-[440px] text-base leading-relaxed text-[#DDD6C5]/85 sm:text-lg">
                Smashed crisp on ripping-hot cast iron. Stacked in eight bold
                layers built to hold every drip.
              </p>
              <div className="mt-8 flex flex-wrap gap-3.5">
                <a
                  href="#menu"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FBF7EE] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#171612]"
                >
                  <span>Explore Menu</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#story"
                  className="inline-flex items-center rounded-full border border-[#FBF7EE]/25 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#FBF7EE]"
                >
                  Our Story
                </a>
              </div>
            </div>
            <div className="flex justify-center">
              <img
                src={SITE_CONFIG.heroBurgerSrc}
                alt="UPCHUCK signature eight-layer smash burger"
                className="w-full max-w-[480px] object-contain"
              />
            </div>
          </div>
        </section>

        <section
          id="build"
          data-nav-theme="light"
          className="bg-[#FBF7EE] px-5 py-20 text-[#171612] sm:px-8 sm:py-28"
        >
          <div className="mx-auto max-w-[1380px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono-label text-[11px] font-semibold text-[#D1382B]">
                  № 02 — The Build
                </p>
                <h2 className="font-display mt-3 text-4xl font-bold leading-[1.02] sm:text-6xl">
                  Eight layers.
                  <span className="block italic text-[#D1382B]">Zero shortcuts.</span>
                </h2>
              </div>
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Burger view mode">
                {(['stacked', 'exploded', 'served'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={reducedView === mode}
                    onClick={() => setReducedView(mode)}
                    className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.12em] cursor-pointer ${
                      reducedView === mode
                        ? 'bg-[#171612] text-[#FBF7EE]'
                        : 'border border-[#171612]/20 text-[#171612]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {BURGER_LAYERS.map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() =>
                      setHighlightedLayer((prev) => (prev === layer.id ? null : layer.id))
                    }
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left cursor-pointer ${
                      highlightedLayer === layer.id
                        ? 'border-[#171612] bg-[#F4B829]/25'
                        : 'border-[#E4DAC5] bg-[#FBF7EE]'
                    }`}
                  >
                    <span
                      className="font-mono-label mt-0.5 text-[11px] font-semibold"
                      style={{ color: layer.accentColor }}
                    >
                      {layer.indexLabel}
                    </span>
                    <span>
                      <span className="font-display block text-base font-bold leading-snug">
                        {layer.name}
                      </span>
                      <span className="block text-xs text-[#5C574D]">{layer.note}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex min-h-[380px] items-center justify-center rounded-3xl bg-[#F3ECE0] p-6">
                {reducedView === 'stacked' && (
                  <img
                    src={SITE_CONFIG.heroBurgerSrc}
                    alt="Assembled eight-layer UPCHUCK smash burger"
                    className="max-h-[400px] w-auto object-contain"
                  />
                )}
                {reducedView === 'served' && (
                  <img
                    src="/images/burger-on-board.webp"
                    alt="UPCHUCK smash burger served on a walnut board with golden fries and house sauce"
                    className="max-h-[400px] w-auto object-contain"
                  />
                )}
                {reducedView === 'exploded' && (
                  <div className="flex w-full max-w-[360px] flex-col items-center gap-2.5">
                    {BURGER_LAYERS.map((layer) => (
                      <img
                        key={layer.id}
                        src={layer.src}
                        alt={layer.name}
                        className={`h-auto object-contain transition-opacity ${
                          highlightedLayer && highlightedLayer !== layer.id
                            ? 'opacity-30'
                            : 'opacity-100'
                        }`}
                        style={{ width: `${Math.round(layer.widthRatio * 74)}%` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      ref={journeyRef}
      className="relative bg-[#FBF7EE]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Unified SINGLE-burger fixed Canvas overlay (z-20 sits ABOVE dark hero curtain z-10!) */}
      <div
        ref={canvasWrapRef}
        className="pointer-events-none fixed inset-0 z-20 h-screen w-screen"
        style={{ willChange: 'transform' }}
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* SECTION 1 — Dark Obsidian Hero Curtain */}
      <section
        id="home"
        ref={heroRef}
        data-nav-theme="dark"
        className="relative z-10 overflow-hidden rounded-b-[28px] bg-[#0F120D] text-[#FBF7EE] shadow-[0_32px_80px_rgba(15,18,13,0.42)] surface-grain sm:rounded-b-[42px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[14%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(230,110,25,0.22)_0%,rgba(126,211,33,0.09)_38%,transparent_72%)] blur-[34px] lg:h-[680px] lg:w-[680px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 bottom-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(126,211,33,0.09)_0%,transparent_70%)] blur-[48px]"
        />

        <div className="relative mx-auto flex min-h-[100svh] max-w-[1380px] flex-col justify-center px-5 pb-20 pt-28 sm:px-8 lg:grid lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-6 lg:pb-16 lg:pt-24">
          <div ref={heroCopyRef} className="relative z-10 flex flex-col items-start will-change-transform">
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

          <div className="relative mt-10 flex items-center justify-center lg:mt-0 lg:pr-12 xl:pr-20">
            <div
              ref={heroRingWrapRef}
              className="relative flex aspect-square w-full max-w-[440px] items-center justify-center sm:max-w-[520px] lg:max-w-[590px]"
            >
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

              <div
                ref={heroAnchorRef}
                data-cursor="active"
                aria-label="UPCHUCK signature eight-layer smash burger"
                className="aspect-[818/755] w-[88%]"
              />
            </div>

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

        <a
          ref={scrollCueRef}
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

      {/* SECTION 2 — Warm Cream Pinned Scroll Stage */}
      <div id="build" className="relative z-0 -mt-12 bg-[#FBF7EE] pt-12">
        <section
          ref={buildPinRef}
          data-nav-theme="light"
          aria-label="Interactive eight-layer burger breakdown"
          className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#FBF7EE] text-[#171612]"
        >
          <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 items-center gap-4 px-5 pb-14 pt-20 sm:px-8 lg:grid-cols-[0.76fr_1.54fr] lg:gap-4 lg:pb-16 lg:pt-24">
            <div ref={buildCopyRef} className="relative z-30 flex flex-col items-start will-change-transform">
              <p className="font-mono-label text-[11px] font-semibold text-[#D1382B]">
                {phase === 'build'
                  ? '№ 02 — The Build'
                  : phase === 'stack' || phase === 'plating'
                    ? '№ 03 — Back Together'
                    : '№ 04 — Served Hot'}
              </p>

              <h2 className="font-display mt-3 text-[clamp(2.4rem,4.6vw,4.2rem)] font-extrabold leading-[0.98] tracking-[-0.025em] text-[#171612]">
                {phase === 'build' && (
                  <>
                    <span>Eight layers.</span>
                    <span className="block italic text-[#D1382B]">Zero shortcuts.</span>
                  </>
                )}
                {(phase === 'stack' || phase === 'plating') && (
                  <>
                    <span>Stacked by hand,</span>
                    <span className="block italic text-[#E66E19]">in monster order.</span>
                  </>
                )}
                {phase === 'serve' && (
                  <>
                    <span>Your order</span>
                    <span className="block italic text-[#D1382B]">is up.</span>
                  </>
                )}
              </h2>

              <p className="mt-4 max-w-[330px] text-sm leading-relaxed text-[#5C574D] sm:text-base">
                {phase === 'build' &&
                  'Hover any layer to feel soft brioche, crisp leaf, and juicy tomato react in real physics.'}
                {(phase === 'stack' || phase === 'plating') &&
                  'Crown last, always. Soft cheddar hugs the lacy seared crust as the empty board slides in below.'}
                {phase === 'serve' &&
                  'Walnut board, golden crispy fries, house sauce ramekin. Eat it loud while it is scorching hot.'}
              </p>

              {phase === 'serve' && (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenOrder}
                    className="inline-flex items-center gap-2 rounded-full bg-[#171612] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#FBF7EE] shadow-[0_12px_28px_rgba(23,22,18,0.2)] transition-colors hover:bg-[#488512] cursor-pointer"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <a
                    href="#menu"
                    className="inline-flex items-center rounded-full border border-[#171612]/25 px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#171612] transition-colors hover:border-[#171612] hover:bg-[#171612]/5"
                  >
                    Explore Menu
                  </a>
                </div>
              )}

              <div className="mt-10 hidden space-y-2.5 lg:block">
                {(
                  [
                    { id: 'build', label: 'Build', active: phase === 'build' },
                    { id: 'stack', label: 'Stack', active: phase === 'stack' },
                    { id: 'serve', label: 'Serve', active: phase === 'plating' || phase === 'serve' },
                  ] as const
                ).map((step) => (
                  <div
                    key={step.id}
                    className={`flex items-center gap-3 font-mono-label text-[10px] transition-colors duration-300 ${
                      step.active ? 'font-semibold text-[#171612]' : 'text-[#5C574D]/55'
                    }`}
                  >
                    <span
                      className={`h-px transition-all duration-300 ${
                        step.active ? 'w-7 bg-[#D1382B]' : 'w-4 bg-[#171612]/20'
                      }`}
                    />
                    <span>{step.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative flex w-full flex-col items-center">
              <div
                ref={buildAnchorRef}
                data-cursor="active"
                className="relative h-[56svh] min-h-[390px] w-full max-w-[880px] sm:h-[64svh] lg:h-[80svh] lg:min-h-[560px]"
              >
                {!assetsReady && (
                  <div
                    aria-live="polite"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <span className="font-mono-label text-[10px] text-[#5C574D]">
                      Preparing 8 layers...
                    </span>
                  </div>
                )}

                <div
                  className="pointer-events-none absolute inset-0 z-30 hidden lg:block"
                  aria-hidden="true"
                >
                  {BURGER_LAYERS.map((layer, idx) => {
                    const isRight = layer.labelSide === 'right';
                    return (
                      <div
                        key={layer.id}
                        ref={(el) => {
                          labelRefs.current[idx] = el;
                        }}
                        className="absolute left-0 top-0 opacity-0 will-change-transform"
                      >
                        <div
                          className={`flex items-center gap-2.5 whitespace-nowrap ${
                            isRight ? 'flex-row' : 'flex-row-reverse'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full ring-4 ring-[#FBF7EE]"
                            style={{ backgroundColor: layer.accentColor }}
                          />
                          <span className="h-px w-8 bg-[#171612]/28" />
                          <div className={isRight ? 'text-left' : 'text-right'}>
                            <span
                              className="font-mono-label block text-[9px] font-semibold leading-none"
                              style={{ color: layer.accentColor }}
                            >
                              {layer.indexLabel}
                            </span>
                            <span className="font-display mt-0.5 block text-[17px] font-bold leading-tight text-[#171612]">
                              {layer.name}
                            </span>
                            <span className="block max-w-[168px] whitespace-normal text-[11px] leading-snug text-[#5C574D]">
                              {layer.note}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {layerCount >= 4 && phase === 'build' && (
                <div className="relative z-30 mt-1 grid w-full max-w-[520px] grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E4DAC5] pt-3 lg:hidden">
                  {BURGER_LAYERS.map((layer) => (
                    <div key={layer.id} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: layer.accentColor }}
                      />
                      <span className="font-mono-label text-[9px] text-[#5C574D]">
                        {layer.indexLabel}
                      </span>
                      <span className="truncate font-semibold text-[#171612]">
                        {layer.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative z-30 mx-auto flex w-full max-w-[1380px] items-center gap-4 px-5 pb-5 sm:px-8 sm:pb-6">
            <span
              ref={statusTextRef}
              className="font-mono-label w-[112px] shrink-0 text-[10px] font-semibold text-[#171612]"
            >
              LAYER 00 / 08
            </span>
            <div className="relative h-px flex-1 overflow-hidden bg-[#171612]/15">
              <div
                ref={progressBarRef}
                className="absolute inset-y-0 left-0 w-full origin-left scale-x-0 bg-[#171612]"
                style={{ willChange: 'transform' }}
              />
            </div>
            <span className="font-mono-label shrink-0 text-[10px] text-[#5C574D]">
              {phase === 'serve' ? 'Served' : 'Scroll'}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
