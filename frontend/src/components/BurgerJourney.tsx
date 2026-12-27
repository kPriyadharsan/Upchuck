import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { BURGER_LAYERS } from '../data/burgerLayers';
import { SITE_CONFIG } from '../data/siteConfig';
import { useMagnetic } from '../hooks/useMagnetic';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

type StagePhase = 'build' | 'stack' | 'serve';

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
    radius: 0.36 + r2 * 0.26,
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

// Measured directly from empty-board-plate.webp (1180 x 620) so our EXACT SAME
// single burger hovers over the empty walnut wood and physically drops onto it!
const PLATE_BURGER_CENTER_X = 0.488;
const PLATE_BURGER_SEAT_Y = 0.688; // bottom heel bun resting point on bare walnut wood
const PLATE_BURGER_WIDTH_RATIO = 0.382;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBackSoft(t: number): number {
  const c1 = 1.05;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Per-layer organic staggered progress so ingredients break apart like a
 * physical studio explosion and settle back down with weighted gravity.
 */
function computeLayerExplode(p: number, delay: number): { value: number; touchSquash: number } {
  const splitStart = 0.07 + delay * 0.42;
  const splitDur = 0.29;
  const reassembleStart = 0.56 + (0.26 - delay) * 0.32;
  const reassembleDur = 0.21;

  if (p < splitStart) return { value: 0, touchSquash: 0 };
  if (p < splitStart + splitDur) {
    const t = clamp01((p - splitStart) / splitDur);
    // Buoyant lift-off overshoot as each ingredient pops loose
    return { value: easeOutBackSoft(t), touchSquash: 0 };
  }
  if (p < reassembleStart) {
    return { value: 1, touchSquash: 0 };
  }
  if (p < reassembleStart + reassembleDur) {
    const t = clamp01((p - reassembleStart) / reassembleDur);
    // Soft cushioned contact compression right as layers kiss back together!
    const squash = Math.exp(-Math.pow((t - 0.92) * 11, 2)) * 0.048;
    return { value: 1 - easeInOutCubic(t), touchSquash: squash };
  }
  return { value: 0, touchSquash: 0 };
}

function computePlateRise(p: number): number {
  if (p < 0.76) return 0;
  return easeOutCubic(clamp01((p - 0.76) / 0.13));
}

function computeBurgerDrop(p: number): { t: number; landingSquash: number } {
  if (p < 0.82) return { t: 0, landingSquash: 0 };
  const raw = clamp01((p - 0.82) / 0.14);
  const eased = easeInOutCubic(raw);
  // Subtle physical landing bounce/cushion right as heel bun contacts walnut wood
  const landingSquash = Math.exp(-Math.pow((raw - 0.92) * 10, 2)) * 0.036;
  return { t: eased, landingSquash };
}

function computeLayerLabelAlpha(p: number, delay: number): number {
  const fadeInStart = 0.28 + delay * 0.42;
  const fadeInDur = 0.08;
  const fadeOutStart = 0.54;
  const fadeOutDur = 0.07;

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

function computeOverallExplode(p: number): number {
  if (p < 0.07) return 0;
  if (p < 0.42) return easeInOutCubic(clamp01((p - 0.07) / 0.35));
  if (p < 0.56) return 1;
  if (p < 0.78) return 1 - easeInOutCubic(clamp01((p - 0.56) / 0.22));
  return 0;
}

function computePhase(p: number): StagePhase {
  if (p < 0.56) return 'build';
  if (p < 0.78) return 'stack';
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
  const pinStartRef = useRef(900);
  const pinEndRef = useRef(4300);
  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0 });
  const phaseRef = useRef<StagePhase>('build');
  const layerCountRef = useRef(0);
  const geomRef = useRef<JourneyGeometry | null>(null);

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

  // Preload all 8 individual layer WebPs + hero assembled burger + walnut board finale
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

  // Measure document-space anchor of hero burger & pinned-viewport anchor of build stage
  const measureGeometry = useCallback(() => {
    const heroAnchor = heroAnchorRef.current;
    const buildAnchor = buildAnchorRef.current;
    const buildPin = buildPinRef.current;
    if (!heroAnchor || !buildAnchor || !buildPin) return;

    const sy = window.scrollY;
    const hRect = heroAnchor.getBoundingClientRect();
    const bRect = buildAnchor.getBoundingClientRect();
    const pinRect = buildPin.getBoundingClientRect();

    // If ScrollTrigger has pinned buildPin, use pinStartRef; else read doc top directly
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

  // Core 60fps unified canvas renderer: ONE burger travels from Hero -> Curtain Handoff -> 8-Layer Split -> Stack -> Walnut Board
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!geomRef.current) measureGeometry();
    const g = geomRef.current;
    if (!g) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sy = window.scrollY;

    // Smoothly scroll the unified fixed canvas upward once past buildPinEnd so it stays locked to #build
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

    // Smooth pointer parallax
    const ptr = pointerRef.current;
    ptr.x += (ptr.targetX - ptr.x) * 0.11;
    ptr.y += (ptr.targetY - ptr.y) * 0.11;

    // Handoff progress across the dark rounded curtain lift (0 = hero resting, 1 = landed on cream stage)
    const handoffSpan = Math.max(1, pinStartRef.current);
    const handoffT = clamp01(sy / handoffSpan);
    const handoffEased = easeInOutCubic(handoffT);

    // Subtle lift-fade of hero copy & circular ring as dark curtain recedes behind the burger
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
    const isDesktop = vw >= 1024;
    if (buildCopyRef.current) {
      // On mobile/tablet, reveal the #build headline smoothly as the traveling burger clears down into its stage
      const copyAlpha = isDesktop ? 1 : clamp01((handoffT - 0.55) / 0.38);
      buildCopyRef.current.style.opacity = copyAlpha.toFixed(3);
      buildCopyRef.current.style.transform = isDesktop
        ? 'none'
        : `translate3d(0, ${((1 - copyAlpha) * 18).toFixed(1)}px, 0)`;
    }

    const p = progressRef.current;
    const explodeOverall = computeOverallExplode(p);
    const plateRise = computePlateRise(p);
    const { t: dropT, landingSquash } = computeBurgerDrop(p);

    // Bigger, bolder build-stage sizing matching the original editorial reference
    const maxBurgerW = isDesktop
      ? Math.min(g.buildAreaW * 0.56, 468)
      : Math.min(g.buildAreaW * 0.78, 320);
    const maxExplodedSpan = g.buildAreaH * (isDesktop ? 0.88 : 0.84);
    const unit = Math.min(maxBurgerW, maxExplodedSpan / 2.04);

    // Travel arc from Hero anchor directly onto Cream Stage anchor (ZERO duplicate burger!)
    const arcLift = -Math.sin(handoffEased * Math.PI) * (isDesktop ? 28 : 16);
    const travelX = lerp(g.heroCenterX, g.pinnedBuildCenterX, handoffEased);
    const travelY = lerp(g.heroCenterY, g.pinnedBuildCenterY, handoffEased) + arcLift;

    // Empty walnut board + white ramekin + golden fries dimensions (NO burger inside!)
    const boardW = Math.min(g.buildAreaW * 0.96, isDesktop ? 790 : 520);
    const boardAspect = assetsRef.current.board
      ? assetsRef.current.board.naturalHeight / assetsRef.current.board.naturalWidth
      : 620 / 1180;
    const boardH = boardW * boardAspect;
    const boardFinalCenterX = g.pinnedBuildCenterX;
    const boardFinalCenterY = g.pinnedBuildCenterY + boardH * 0.17;
    const boardRiseOffsetY = (1 - plateRise) * (isDesktop ? 240 : 180);
    const boardCenterY = boardFinalCenterY + boardRiseOffsetY;

    // EXACT landing coordinates where our SINGLE burger seats onto the bare walnut wood!
    const boardSeatX = boardFinalCenterX + (PLATE_BURGER_CENTER_X - 0.5) * boardW;
    const boardSeatBottomY =
      boardFinalCenterY - boardH / 2 + PLATE_BURGER_SEAT_Y * boardH;
    const boardBurgerTargetW = boardW * PLATE_BURGER_WIDTH_RATIO;
    const burgerAspect = assetsRef.current.assembled
      ? assetsRef.current.assembled.naturalHeight / assetsRef.current.assembled.naturalWidth
      : 755 / 818;
    const boardBurgerTargetH = boardBurgerTargetW * burgerAspect;
    const boardSeatCenterY = boardSeatBottomY - boardBurgerTargetH * 0.465;

    // While the empty plate rises, our exact burger lifts slightly to hover above the bare wood!
    const hoverLiftY = plateRise * (1 - dropT) * (isDesktop ? -52 : -34);
    const centerX = lerp(travelX, boardSeatX, dropT);
    const centerY =
      lerp(travelY, boardSeatCenterY, dropT) + hoverLiftY;
    const burgerBaseW = lerp(
      lerp(g.heroW, unit * 1.06, handoffEased),
      boardBurgerTargetW,
      dropT,
    );

    const activeUnit = burgerBaseW / 1.06;

    // 1. Subtle volumetric warm studio backlight behind layers on cream
    if (handoffT > 0.35 && plateRise < 0.96) {
      const auraAlpha =
        clamp01((handoffT - 0.35) / 0.5) *
        (1 - plateRise) *
        lerp(0.2, 0.36, explodeOverall);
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

    // 2. Grounded elliptical studio contact shadow beneath the burger (while on cream)
    if (plateRise < 0.25) {
      const fadeOut = 1 - clamp01(plateRise / 0.25);
      const darkShadowStrength = lerp(0.56, 0.19, handoffEased);
      const shadowAlpha =
        fadeOut * lerp(darkShadowStrength, 0.1, explodeOverall);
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

    // 3. Organic floating sesame seeds, cracked black pepper, flaky sea salt & green herb flecks
    if (explodeOverall > 0.03 && dropT < 0.6) {
      const pAlpha = explodeOverall * (1 - dropT) * 0.88;
      ctx.save();
      for (let i = 0; i < PARTICLES.length; i += 1) {
        const pt = PARTICLES[i];
        const spread = lerp(0.32, 1.02, explodeOverall);
        const px =
          centerX +
          Math.cos(pt.angle) * activeUnit * pt.radius * (1.02 + spread * 0.4) +
          ptr.x * 18 * pt.depth;
        const py =
          centerY +
          pt.yBias * activeUnit * (0.42 + explodeOverall * 0.54) +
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

    // 4. EMPTY walnut wood board + white sauce ramekin + golden fries glides UP underneath the hovering burger!
    if (assets.board && plateRise > 0.01) {
      ctx.save();
      ctx.globalAlpha = plateRise;
      ctx.translate(boardFinalCenterX + ptr.x * 5, boardCenterY + ptr.y * 3);
      ctx.drawImage(assets.board, -boardW / 2, -boardH / 2, boardW, boardH);
      ctx.restore();

      // Dynamic shadow cast directly by our SINGLE hovering burger onto the bare walnut wood!
      // Soft & wide while hovering high; tight & deep right as the heel bun touches the wood!
      const woodShadowY = boardSeatBottomY + boardRiseOffsetY - 4;
      const woodShadowAlpha = lerp(0.32, 0.72, dropT) * plateRise;
      const woodShadowRx = boardBurgerTargetW * lerp(0.49, 0.42, dropT);
      const woodShadowRy = lerp(22, 11, dropT);
      const wsGrad = ctx.createRadialGradient(
        centerX + ptr.x * 5,
        woodShadowY,
        woodShadowRx * 0.08,
        centerX + ptr.x * 5,
        woodShadowY,
        woodShadowRx,
      );
      wsGrad.addColorStop(0, `rgba(18, 9, 3, ${woodShadowAlpha.toFixed(3)})`);
      wsGrad.addColorStop(0.65, `rgba(26, 13, 5, ${(woodShadowAlpha * 0.35).toFixed(3)})`);
      wsGrad.addColorStop(1, 'rgba(26, 13, 5, 0)');
      ctx.save();
      ctx.translate(centerX + ptr.x * 5, woodShadowY);
      ctx.scale(1, woodShadowRy / woodShadowRx);
      ctx.fillStyle = wsGrad;
      ctx.beginPath();
      ctx.arc(0, 0, woodShadowRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Crisp SINGLE burger (NEVER swaps to a second burger on the plate!)
    const splitBlend = clamp01(explodeOverall / 0.1);
    const intactAlpha = 1 - splitBlend;
    const layersAlpha = splitBlend;

    if (assets.assembled && intactAlpha > 0.01) {
      const targetH = burgerBaseW * burgerAspect;
      const tiltAngle =
        ptr.x * lerp(0.055, 0.02, Math.max(handoffEased, dropT)) +
        (1 - handoffEased) * -0.015 * Math.sin(handoffT * Math.PI);
      const arcScale = 1 + Math.sin(handoffT * Math.PI) * 0.04;
      const scaleX = arcScale * (1 + landingSquash);
      const scaleY = arcScale * (1 - landingSquash);

      ctx.save();
      ctx.globalAlpha = intactAlpha;
      ctx.translate(
        centerX + ptr.x * lerp(14, 7, Math.max(handoffEased, dropT)),
        centerY + ptr.y * lerp(10, 4, Math.max(handoffEased, dropT)),
      );
      ctx.rotate(tiltAngle);
      ctx.scale(scaleX, scaleY);

      if (handoffT < 0.98) {
        ctx.shadowColor = `rgba(0, 0, 0, ${(0.52 * (1 - handoffEased * 0.65)).toFixed(3)})`;
        ctx.shadowBlur = lerp(42, 22, handoffEased);
        ctx.shadowOffsetY = lerp(26, 12, handoffEased);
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

    // 6. Render all 8 individual photorealistic ingredient layers with alternating tilts, soft physics & shadows
    if (layersAlpha > 0.01) {
      const drawOrder = BURGER_LAYERS.map((spec, idx) => ({ spec, idx })).sort(
        (a, b) => a.spec.zIndex - b.spec.zIndex,
      );

      for (const { spec, idx } of drawOrder) {
        const img = assets.layers[idx];
        if (!img || !img.complete || img.naturalWidth === 0) continue;

        const { value: layerExplode, touchSquash } = computeLayerExplode(p, spec.splitDelay);
        const clamped = clamp01(layerExplode);

        const targetW = activeUnit * spec.widthRatio;
        const targetH = targetW * (img.naturalHeight / img.naturalWidth);

        // Gentle buoyant floating micro-breath while suspended apart
        const floatBob = Math.sin(p * Math.PI * 5 + idx * 1.15) * 3.2 * clamped;

        const offsetX = lerp(0, spec.explodedOffsetX, layerExplode) * activeUnit;
        const offsetY =
          lerp(spec.stackedOffsetY, spec.explodedOffsetY, layerExplode) * activeUnit +
          floatBob;
        const tilt =
          spec.explodedTilt * layerExplode +
          ptr.x * 0.028 * spec.depth * (0.35 + clamped * 0.65);

        const depthScale = 1 + clamped * (spec.depth - 0.52) * 0.036;
        const sx = depthScale * (1 + touchSquash);
        const sy = depthScale * (1 - touchSquash);

        const lx =
          centerX +
          offsetX +
          ptr.x * 24 * spec.depth * (0.3 + clamped * 0.7);
        const ly =
          centerY +
          offsetY +
          ptr.y * 14 * spec.depth * (0.3 + clamped * 0.7);

        // Realistic soft ambient contact shadow ellipse cast downward beneath each lifted layer
        if (clamped > 0.08 && spec.zIndex > 1) {
          ctx.save();
          const interAlpha = 0.16 * clamped * layersAlpha;
          const interRx = targetW * 0.42;
          const interRy = Math.max(5, targetH * 0.15);
          const interY = ly + targetH * 0.36 + 11 * clamped;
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
        ctx.rotate(tilt);
        ctx.scale(sx, sy);
        if (clamped > 0.05) {
          ctx.shadowColor = 'rgba(26, 18, 10, 0.2)';
          ctx.shadowBlur = 20 * clamped;
          ctx.shadowOffsetY = 10 * clamped;
        }
        ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();

        // Sync floating editorial HTML label directly to live viewport coordinates of each tilted layer!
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

    // Progress bar & discrete status label
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamp01(p).toFixed(4)})`;
    }
    if (statusTextRef.current) {
      const label =
        p < 0.56
          ? `LAYER ${String(Math.round(clamp01(explodeOverall) * 8)).padStart(2, '0')} / 08`
          : p < 0.78
            ? 'STACKING'
            : p < 0.94
              ? 'PLATING'
              : 'SERVED';
      statusTextRef.current.textContent = label;
    }
  }, [measureGeometry]);

  // GSAP ScrollTrigger pinned choreography + continuous 60fps rAF loop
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
        end: () => (window.innerWidth >= 1024 ? '+=3400' : '+=2400'),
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
    const loop = () => {
      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const onResize = () => {
      ScrollTrigger.refresh();
      updateBounds();
      drawFrame();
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
      drawFrame();
    }
  }, [assetsReady, drawFrame, measureGeometry, reducedMotion]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
    pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
  };

  // Accessible reduced-motion fallback (static hero burger + interactive layer tab explorer)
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
      {/* Unified single-burger fixed Canvas overlay (z-20 sits ABOVE dark hero curtain z-10!) */}
      <div
        ref={canvasWrapRef}
        className="pointer-events-none fixed inset-0 z-20 h-screen w-screen"
        style={{ willChange: 'transform' }}
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* SECTION 1 — Dark Obsidian Hero Curtain (slides UP behind the single traveling burger) */}
      <section
        id="home"
        ref={heroRef}
        data-nav-theme="dark"
        className="relative z-10 overflow-hidden rounded-b-[28px] bg-[#0F120D] text-[#FBF7EE] shadow-[0_32px_80px_rgba(15,18,13,0.42)] surface-grain sm:rounded-b-[42px]"
      >
        {/* Warm ember + subtle monster-green ambient lighting behind burger anchor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[14%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(230,110,25,0.22)_0%,rgba(126,211,33,0.09)_38%,transparent_72%)] blur-[34px] lg:h-[680px] lg:w-[680px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 bottom-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(126,211,33,0.09)_0%,transparent_70%)] blur-[48px]"
        />

        <div className="relative mx-auto flex min-h-[100svh] max-w-[1380px] flex-col justify-center px-5 pb-20 pt-28 sm:px-8 lg:grid lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-6 lg:pb-16 lg:pt-24">
          {/* Left editorial headline column */}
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

          {/* Right slot: rotating ring + invisible layout anchor where the SINGLE canvas burger begins */}
          <div className="relative mt-10 flex items-center justify-center lg:mt-0 lg:pr-12 xl:pr-20">
            <div
              ref={heroRingWrapRef}
              className="relative flex aspect-square w-full max-w-[420px] items-center justify-center sm:max-w-[500px] lg:max-w-[560px]"
            >
              {/* Mascot badge anchored cleanly outside circular ring */}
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

              {/* Exact layout anchor for the unified traveling canvas burger (NO duplicate <img>!) */}
              <div
                ref={heroAnchorRef}
                data-cursor="active"
                aria-label="UPCHUCK signature eight-layer smash burger"
                className="aspect-[818/755] w-[86%]"
              />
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

      {/* SECTION 2 — Warm Cream Pinned Scroll Stage (receives the exact same traveling burger!) */}
      <div id="build" className="relative z-0 -mt-12 bg-[#FBF7EE] pt-12">
        <section
          ref={buildPinRef}
          data-nav-theme="light"
          aria-label="Interactive eight-layer burger breakdown"
          className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#FBF7EE] text-[#171612]"
        >
          <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 items-center gap-4 px-5 pb-14 pt-20 sm:px-8 lg:grid-cols-[0.82fr_1.48fr] lg:gap-6 lg:pb-16 lg:pt-24">
            {/* Left editorial copy column */}
            <div ref={buildCopyRef} className="relative z-30 flex flex-col items-start will-change-transform">
              <p className="font-mono-label text-[11px] font-semibold text-[#D1382B]">
                {phase === 'build'
                  ? '№ 02 — The Build'
                  : phase === 'stack'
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
                {phase === 'stack' && (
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

              <p className="mt-4 max-w-[340px] text-sm leading-relaxed text-[#5C574D] sm:text-base">
                {phase === 'build' &&
                  'Every burger is stacked in the exact same sequence so each bite delivers crunch, melt, char, and sauce.'}
                {phase === 'stack' &&
                  'Crown last, always. Aged cheddar hugs the lacy seared crust while the stack settles tight.'}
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

              {/* Vertical stage stepper (desktop) */}
              <div className="mt-10 hidden space-y-2.5 lg:block">
                {(
                  [
                    { id: 'build', label: 'Build' },
                    { id: 'stack', label: 'Stack' },
                    { id: 'serve', label: 'Serve' },
                  ] as const
                ).map((step) => {
                  const isActive = phase === step.id;
                  return (
                    <div
                      key={step.id}
                      className={`flex items-center gap-3 font-mono-label text-[10px] transition-colors duration-300 ${
                        isActive ? 'font-semibold text-[#171612]' : 'text-[#5C574D]/55'
                      }`}
                    >
                      <span
                        className={`h-px transition-all duration-300 ${
                          isActive ? 'w-7 bg-[#D1382B]' : 'w-4 bg-[#171612]/20'
                        }`}
                      />
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Center-right stage slot + staggered floating ingredient labels synced to the single canvas */}
            <div className="relative flex w-full flex-col items-center">
              <div
                ref={buildAnchorRef}
                data-cursor="active"
                className="relative h-[54svh] min-h-[380px] w-full max-w-[820px] sm:h-[62svh] lg:h-[78svh] lg:min-h-[540px]"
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

                {/* Desktop staggered floating labels (z-30 sits cleanly beside the canvas burger) */}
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

              {/* Mobile/tablet clean 2-column numbered legend grid */}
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

          {/* Bottom minimal linear progress bar */}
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
