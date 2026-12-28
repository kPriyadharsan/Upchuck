import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HERO_BASE_HEIGHT, HERO_BASE_WIDTH, HERO_SLICES } from '../data/heroSlices';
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

interface SoftLayerState {
  x: number;
  y: number;
  rot: number;
  scaleX: number;
  scaleY: number;
  initialized: boolean;
}

const PARTICLES: Particle[] = Array.from({ length: 50 }, (_, idx) => {
  const s1 = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(idx * 93.9898 + 19.133) * 19283.1234;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(idx * 41.321 + 5.77) * 28172.44;
  const r3 = s3 - Math.floor(s3);
  const kinds: Particle['kind'][] = ['sesame', 'pepper', 'salt', 'sesame', 'herb', 'pepper'];
  return {
    angle: r1 * Math.PI * 2,
    radius: 0.37 + r2 * 0.25,
    yBias: (r3 - 0.5) * 2.0,
    size: 1.8 + r1 * 3.2,
    rotation: r2 * Math.PI,
    kind: kinds[idx % kinds.length],
    speed: 0.45 + r3 * 0.75,
    depth: 0.4 + r2 * 1.0,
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

// Exact heroic seat measured directly against user reference (media_1798443676038_25e393f4.jpg)
// on low-angle board-empty-perfect.webp (1074 x 375): burger tucks right between ramekin & fries
// flush on the flat walnut deck just behind the chamfered front bevel!
const BOARD_BURGER_CX = 0.448;
const BOARD_BURGER_BOTTOM_Y = 0.745;
const BOARD_BURGER_WIDTH_RATIO = 0.515;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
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

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * ONE burger, 8 pixel-exact slices, ONE real walnut plate (ZERO swap, ZERO 2nd burger, ZERO flicker, ZERO bounce):
 *   Hero -> 0.06 : Exact same 8 hero-slice layers locked tight (= 100% hero-burger.webp, 0px diff!)
 *   0.06 -> 0.40 : Those EXACT SAME 8 hero slices glide vertically apart as 3D interior caps unfold behind them
 *   0.40 -> 0.54 : Peak exploded hold with alternating editorial labels & soft hover reaction
 *   0.54 -> 0.70 : Exact same 8 slices glide cleanly back together, tucking interior caps flat
 *   0.70 -> 0.84 : SINGLE real empty walnut board (board-empty-perfect.webp) rises beneath the hovering burger
 *   0.85 -> 0.96 : Exact same burger glides straight down into the bare walnut pocket between ramekin & fries
 *   0.96 -> 1.00 : Served hold — same burger, same plate, ZERO swap, ZERO color shift!
 */
function computeLayerExplodeTarget(p: number, delay: number): number {
  const splitStart = 0.06 + delay * 0.36;
  const splitDur = 0.25;
  const rewrapStart = 0.54 + (0.18 - delay) * 0.24;
  const rewrapDur = 0.135;

  if (p < splitStart) return 0;
  if (p < splitStart + splitDur) {
    return easeInOutSine(clamp01((p - splitStart) / splitDur));
  }
  if (p < rewrapStart) return 1;
  if (p < rewrapStart + rewrapDur) {
    return 1 - easeInOutSine(clamp01((p - rewrapStart) / rewrapDur));
  }
  return 0;
}

function computeOverallExplode(p: number): number {
  if (p < 0.06) return 0;
  if (p < 0.4) return easeInOutSine(clamp01((p - 0.06) / 0.34));
  if (p < 0.54) return 1;
  if (p < 0.715) return 1 - easeInOutSine(clamp01((p - 0.54) / 0.175));
  return 0;
}

function computePlateRise(p: number): number {
  if (p < 0.72) return 0;
  if (p > 0.84) return 1;
  return easeOutCubic(clamp01((p - 0.72) / 0.12));
}

function computeBurgerDrop(p: number): number {
  if (p < 0.855) return 0;
  if (p > 0.955) return 1;
  return easeInOutCubic(clamp01((p - 0.855) / 0.1));
}

function computeLayerLabelAlpha(p: number, delay: number): number {
  const fadeInStart = 0.27 + delay * 0.36;
  const fadeInDur = 0.08;
  const fadeOutStart = 0.51;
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
  pinnedBuildCenterX: number;
  pinnedBuildCenterY: number;
  buildAreaW: number;
  buildAreaH: number;
  buildAreaLeft: number;
  buildAreaTop: number;
}

interface LoadedAssets {
  slices: (HTMLImageElement | null)[];
  caps: (HTMLImageElement | null)[];
  boardEmpty: HTMLImageElement | null;
}

interface BurgerJourneyProps {
  onOpenOrder: () => void;
}

export function BurgerJourney({ onOpenOrder }: BurgerJourneyProps) {
  const reducedMotion = useReducedMotion();
  const primaryMag = useMagnetic<HTMLAnchorElement>(0.2);

  const journeyRef = useRef<HTMLDivElement | null>(null);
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
  const lastTimeRef = useRef(0);
  const pinStartRef = useRef(900);
  const pinEndRef = useRef(4700);
  const pointerRef = useRef({
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    screenX: -999,
    screenY: -999,
  });
  const phaseRef = useRef<StagePhase>('build');
  const layerCountRef = useRef(0);
  const geomRef = useRef<JourneyGeometry | null>(null);

  const softLayersRef = useRef<SoftLayerState[]>(
    HERO_SLICES.map(() => ({
      x: 0,
      y: 0,
      rot: 0,
      scaleX: 1,
      scaleY: 1,
      initialized: false,
    })),
  );
  const prevLayerRectsRef = useRef<{ x: number; y: number; w: number; h: number }[]>(
    HERO_SLICES.map(() => ({ x: 0, y: 0, w: 0, h: 0 })),
  );

  const assetsRef = useRef<LoadedAssets>({
    slices: HERO_SLICES.map(() => null),
    caps: HERO_SLICES.map(() => null),
    boardEmpty: null,
  });

  const [phase, setPhase] = useState<StagePhase>('build');
  const [layerCount, setLayerCount] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [reducedView, setReducedView] = useState<'exploded' | 'stacked' | 'served'>('exploded');
  const [highlightedLayer, setHighlightedLayer] = useState<string | null>(null);

  // Preload ONE burger split into 8 pixel-exact hero slices + 8 hidden 3D caps + ONE real walnut board!
  useEffect(() => {
    let cancelled = false;
    let loaded = 0;
    const total = HERO_SLICES.length * 2 + 1;

    const done = () => {
      loaded += 1;
      if (!cancelled && loaded >= total) {
        setAssetsReady(true);
      }
    };

    const loadImg = (src: string, assign: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) assign(img);
        done();
      };
      img.onerror = done;
      img.src = src;
    };

    HERO_SLICES.forEach((slice, idx) => {
      loadImg(slice.src, (img) => {
        assetsRef.current.slices[idx] = img;
      });
      loadImg(slice.capSrc, (img) => {
        assetsRef.current.caps[idx] = img;
      });
    });
    loadImg(SITE_CONFIG.servedBoardSrc, (img) => {
      assetsRef.current.boardEmpty = img;
    });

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
    const buildOffsetFromPinTop = bRect.top - pinRect.top;

    geomRef.current = {
      heroCenterX: hRect.left + hRect.width / 2,
      heroCenterY: hRect.top + sy + hRect.height / 2,
      heroW: hRect.width,
      pinnedBuildCenterX: bRect.left + bRect.width / 2,
      pinnedBuildCenterY: buildOffsetFromPinTop + bRect.height / 2,
      buildAreaW: bRect.width,
      buildAreaH: bRect.height,
      buildAreaLeft: bRect.left,
      buildAreaTop: buildOffsetFromPinTop,
    };
  }, []);

  const drawFrame = useCallback(
    (now: number) => {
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
      const dt = Math.min(0.033, Math.max(0.004, rawDt));

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sy = window.scrollY;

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
      ptr.x = damp(ptr.x, ptr.targetX, 7.2, dt);
      ptr.y = damp(ptr.y, ptr.targetY, 7.2, dt);

      const handoffSpan = Math.max(1, pinStartRef.current);
      const handoffT = clamp01(sy / handoffSpan);
      const handoffEased = easeInOutSine(handoffT);
      const isDesktop = vw >= 1024;

      if (heroCopyRef.current) {
        heroCopyRef.current.style.opacity = String(clamp01(1 - handoffT * 1.25));
        heroCopyRef.current.style.transform = `translate3d(0, ${(-handoffT * 26).toFixed(1)}px, 0)`;
      }
      if (heroRingWrapRef.current) {
        heroRingWrapRef.current.style.opacity = String(clamp01(1 - handoffT * 1.45));
      }
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = String(clamp01(1 - handoffT * 2.8));
      }

      const p = progressRef.current;
      const explodeOverall = computeOverallExplode(p);
      const plateRise = computePlateRise(p);
      const dropT = computeBurgerDrop(p);

      if (buildCopyRef.current) {
        buildCopyRef.current.style.opacity = isDesktop ? '1' : clamp01((handoffT - 0.55) / 0.38).toFixed(3);
        buildCopyRef.current.style.transform = isDesktop
          ? 'none'
          : `translate3d(0, ${((1 - clamp01((handoffT - 0.55) / 0.38)) * 18).toFixed(1)}px, 0)`;
      }

      const heroAspect = HERO_BASE_HEIGHT / HERO_BASE_WIDTH;
      const maxBurgerW = isDesktop
        ? Math.min(g.buildAreaW * 0.56, 465)
        : Math.min(g.buildAreaW * 0.74, 285);
      const maxExplodedSpan = g.buildAreaH * (isDesktop ? 0.89 : 0.61);
      const buildUnit = Math.min(maxBurgerW, maxExplodedSpan / (1.96 * heroAspect));

      // Travel arc from Hero ring center to Cream stage center
      const arcLift = -Math.sin(handoffEased * Math.PI) * (isDesktop ? 24 : 14);
      const travelX = lerp(g.heroCenterX, g.pinnedBuildCenterX, handoffEased);
      const travelY = lerp(g.heroCenterY, g.pinnedBuildCenterY, handoffEased) + arcLift;

      // SINGLE real low-angle walnut serving board (board-empty-perfect.webp, 1074 x 375)
      // Anchored low & wide near the bottom progress hairline just like the reference frame!
      const assets = assetsRef.current;
      const boardW = isDesktop
        ? Math.min(vw * 0.67, 975)
        : Math.min(vw - 18, 392);
      const boardAspect = assets.boardEmpty
        ? assets.boardEmpty.naturalHeight / assets.boardEmpty.naturalWidth
        : 375 / 1074;
      const boardH = boardW * boardAspect;
      const boardFinalCX = isDesktop
        ? Math.min(vw - boardW / 2 - 42, Math.max(g.pinnedBuildCenterX + 18, boardW / 2 + 430))
        : vw / 2;
      const boardFinalBottom = isDesktop ? vh - 68 : vh - 96;
      const boardFinalCY = boardFinalBottom - boardH / 2;
      const boardRiseOffsetY = (1 - plateRise) * (isDesktop ? 320 : 240);
      const boardCY = boardFinalCY + boardRiseOffsetY;

      // Exact landing seat directly on bare low-angle walnut center between ramekin & fries!
      const boardBurgerW = boardW * BOARD_BURGER_WIDTH_RATIO;
      const boardBurgerH = boardBurgerW * heroAspect;
      const boardSeatX = boardFinalCX + (BOARD_BURGER_CX - 0.5) * boardW;
      const boardSeatBottomY =
        boardFinalCY - boardH / 2 + BOARD_BURGER_BOTTOM_Y * boardH;
      const boardSeatCY = boardSeatBottomY - boardBurgerH / 2;

      // Clear vertical hover gap above bare walnut wood while empty board arrives
      const highHoverCY = boardSeatCY - (isDesktop ? 142 : 108);

      const hoverBlend = easeInOutSine(clamp01((p - 0.7) / 0.1));
      const preDropX = lerp(travelX, boardSeatX, hoverBlend);
      const preDropY = lerp(travelY, highHoverCY, hoverBlend);
      const preDropW = lerp(
        lerp(g.heroW, buildUnit, handoffEased),
        boardBurgerW * 1.02,
        hoverBlend,
      );

      const centerX = lerp(preDropX, boardSeatX, dropT);
      const centerY = lerp(preDropY, boardSeatCY, dropT);
      const drawW = lerp(preDropW, boardBurgerW, dropT);
      const drawH = drawW * heroAspect;
      const activeUnit = buildUnit;

      // 1. Subtle volumetric warm golden studio glow behind cream stage
      if (handoffT > 0.35 && plateRise < 0.96) {
        const auraAlpha =
          clamp01((handoffT - 0.35) / 0.5) *
          (1 - plateRise) *
          lerp(0.18, 0.32, explodeOverall);
        const auraR = activeUnit * lerp(0.95, 1.48, explodeOverall);
        const auraGrad = ctx.createRadialGradient(
          travelX,
          travelY,
          auraR * 0.06,
          travelX,
          travelY,
          auraR,
        );
        auraGrad.addColorStop(0, `rgba(244, 184, 41, ${auraAlpha.toFixed(3)})`);
        auraGrad.addColorStop(0.55, `rgba(230, 110, 25, ${(auraAlpha * 0.25).toFixed(3)})`);
        auraGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
        ctx.save();
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(travelX, travelY, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Grounded shadow beneath burger on Hero / Cream
      if (plateRise < 0.2) {
        const fadeOut = 1 - clamp01(plateRise / 0.2);
        const darkShadow = lerp(0.56, 0.19, handoffEased);
        const shadowAlpha = fadeOut * lerp(darkShadow, 0.09, explodeOverall);
        const shadowY =
          centerY + activeUnit * lerp(0.47, 1.03, explodeOverall);
        const shadowRx = activeUnit * lerp(0.54, 0.68, explodeOverall);
        const shadowRy = activeUnit * lerp(0.088, 0.056, explodeOverall);
        const sGrad = ctx.createRadialGradient(
          centerX + ptr.x * 5,
          shadowY,
          shadowRx * 0.08,
          centerX + ptr.x * 5,
          shadowY,
          shadowRx,
        );
        const rgb = handoffEased < 0.5 ? '0, 0, 0' : '30, 22, 14';
        sGrad.addColorStop(0, `rgba(${rgb}, ${shadowAlpha.toFixed(3)})`);
        sGrad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.save();
        ctx.translate(centerX + ptr.x * 5, shadowY);
        ctx.scale(1, shadowRy / shadowRx);
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(0, 0, shadowRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Delicate floating sesame seeds, sea-salt flakes, pepper & herb flecks during split
      if (explodeOverall > 0.04 && dropT < 0.45) {
        const pAlpha = explodeOverall * (1 - dropT) * 0.85;
        ctx.save();
        for (let i = 0; i < PARTICLES.length; i += 1) {
          const pt = PARTICLES[i];
          const spread = lerp(0.32, 1.0, explodeOverall);
          const px =
            travelX +
            Math.cos(pt.angle) * activeUnit * pt.radius * (1.02 + spread * 0.36) +
            ptr.x * 16 * pt.depth;
          const py =
            travelY +
            pt.yBias * activeUnit * (0.44 + explodeOverall * 0.52) +
            Math.sin(now * 0.0012 + i * 1.1) * 5 +
            ptr.y * 9 * pt.depth;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pt.rotation + explodeOverall * pt.speed * 0.65);
          ctx.globalAlpha =
            pAlpha * (pt.kind === 'sesame' ? 0.88 : pt.kind === 'salt' ? 0.68 : 0.62);

          if (pt.kind === 'sesame') {
            ctx.fillStyle = '#E6C17E';
            ctx.beginPath();
            ctx.ellipse(0, 0, pt.size * 0.95, pt.size * 0.43, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (pt.kind === 'salt') {
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = 'rgba(180,170,152,0.45)';
            ctx.lineWidth = 0.6;
            const s = pt.size * 0.48;
            ctx.beginPath();
            ctx.rect(-s, -s, s * 2, s * 1.7);
            ctx.fill();
            ctx.stroke();
          } else if (pt.kind === 'herb') {
            ctx.fillStyle = '#4D9614';
            ctx.beginPath();
            ctx.ellipse(0, 0, pt.size * 0.58, pt.size * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#2B241D';
            ctx.beginPath();
            ctx.arc(0, 0, pt.size * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // 4. SINGLE REAL WALNUT BOARD (board-empty-perfect.webp) — NEVER swaps to another plate!
      if (assets.boardEmpty && plateRise > 0.01) {
        // Soft natural table shadow beneath the low-angle walnut board on #FBF7EE cream
        const tableShadowX = boardFinalCX + ptr.x * 3 + boardW * 0.012;
        const tableShadowY = boardCY + ptr.y * 2 + boardH * 0.46;
        const tableRx = boardW * 0.5;
        const tableRy = boardH * 0.12;
        const tsGrad = ctx.createRadialGradient(
          tableShadowX,
          tableShadowY,
          tableRx * 0.2,
          tableShadowX,
          tableShadowY,
          tableRx,
        );
        tsGrad.addColorStop(0, `rgba(28, 15, 6, ${(0.28 * plateRise).toFixed(3)})`);
        tsGrad.addColorStop(0.58, `rgba(42, 24, 10, ${(0.12 * plateRise).toFixed(3)})`);
        tsGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
        ctx.save();
        ctx.translate(tableShadowX, tableShadowY);
        ctx.scale(1, tableRy / tableRx);
        ctx.fillStyle = tsGrad;
        ctx.beginPath();
        ctx.arc(0, 0, tableRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = plateRise;
        ctx.translate(boardFinalCX + ptr.x * 3, boardCY + ptr.y * 2);
        ctx.drawImage(assets.boardEmpty, -boardW / 2, -boardH / 2, boardW, boardH);
        ctx.restore();

        // Dual realistic walnut wood shadows cast by our exact burger (key light upper-left -> shadow leans slightly right):
        // (a) Soft wide ambient occlusion shadow shrinking & darkening as burger nears wood
        const woodShadowX = centerX + ptr.x * 3 + lerp(2, 7, dropT);
        const woodShadowY = boardSeatBottomY + boardRiseOffsetY - 3;
        const woodShadowAlpha = lerp(0.24, 0.66, dropT) * plateRise;
        const woodShadowRx = boardBurgerW * lerp(0.56, 0.47, dropT);
        const woodShadowRy = lerp(26, 15, dropT);
        const wsGrad = ctx.createRadialGradient(
          woodShadowX,
          woodShadowY,
          woodShadowRx * 0.08,
          woodShadowX,
          woodShadowY,
          woodShadowRx,
        );
        wsGrad.addColorStop(0, `rgba(18, 8, 2, ${woodShadowAlpha.toFixed(3)})`);
        wsGrad.addColorStop(0.6, `rgba(26, 12, 4, ${(woodShadowAlpha * 0.4).toFixed(3)})`);
        wsGrad.addColorStop(1, 'rgba(26, 12, 4, 0)');
        ctx.save();
        ctx.translate(woodShadowX, woodShadowY);
        ctx.scale(1, woodShadowRy / woodShadowRx);
        ctx.fillStyle = wsGrad;
        ctx.beginPath();
        ctx.arc(0, 0, woodShadowRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // (b) Tight dark heel-bun contact crease appearing smoothly right at touchdown!
        if (dropT > 0.68) {
          const contactT = clamp01((dropT - 0.68) / 0.32);
          const creaseRx = boardBurgerW * 0.4;
          const creaseRy = 7.5;
          const cGrad = ctx.createRadialGradient(
            centerX + ptr.x * 3 + 2,
            woodShadowY - 2,
            creaseRx * 0.12,
            centerX + ptr.x * 3 + 2,
            woodShadowY - 2,
            creaseRx,
          );
          cGrad.addColorStop(0, `rgba(10, 4, 1, ${(0.82 * contactT).toFixed(3)})`);
          cGrad.addColorStop(1, 'rgba(10, 4, 1, 0)');
          ctx.save();
          ctx.translate(centerX + ptr.x * 3 + 2, woodShadowY - 2);
          ctx.scale(1, creaseRy / creaseRx);
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.arc(0, 0, creaseRx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 5. UNIFIED SINGLE BURGER RIG — ALWAYS the exact 8 pixel-true hero slices!
      //    Zero hard switch, zero second burger style, zero crossfade flicker!
      //    Hidden 3D interior caps smoothly unfold strictly behind each slice only as it separates.
      const sxScale = drawW / HERO_BASE_WIDTH;
      const syScale = drawH / HERO_BASE_HEIGHT;
      const isInteractiveSplit = explodeOverall > 0.25 && plateRise < 0.05;

      let hoveredIdx = -1;
      if (isInteractiveSplit && ptr.screenX >= 0) {
        for (let i = 0; i < HERO_SLICES.length; i += 1) {
          const r = prevLayerRectsRef.current[i];
          if (
            ptr.screenX >= r.x - 14 &&
            ptr.screenX <= r.x + r.w + 14 &&
            ptr.screenY >= r.y - 6 &&
            ptr.screenY <= r.y + r.h + 6
          ) {
            hoveredIdx = i;
            break;
          }
        }
      }

      const globalTiltFlatten = 1 - Math.max(dropT, handoffT * 0.5);
      const globalRot = ptr.x * 0.042 * globalTiltFlatten * (1 - explodeOverall);
      const landingCushion =
        p >= 0.91 && p <= 0.96
          ? Math.sin(clamp01((p - 0.91) / 0.05) * Math.PI) * 0.014
          : 0;
      const globalShiftX =
        ptr.x * lerp(14, 3, Math.max(handoffEased, dropT)) * (1 - explodeOverall);
      const globalShiftY =
        ptr.y * lerp(10, 2, Math.max(handoffEased, dropT)) * (1 - explodeOverall);

      // Draw strictly back-to-front (08 bottom bun -> 01 top bun) so overlapping front lips read naturally!
      for (let idx = HERO_SLICES.length - 1; idx >= 0; idx -= 1) {
        const spec = HERO_SLICES[idx];
        const sliceImg = assets.slices[idx];
        const capImg = assets.caps[idx];
        if (!sliceImg || !sliceImg.complete || sliceImg.naturalWidth === 0) continue;

        const targetExplode = computeLayerExplodeTarget(p, spec.splitDelay);
        const state = softLayersRef.current[idx];

        let hoverX = 0;
        let hoverY = 0;
        let hoverRot = 0;
        let hoverSq = 0;
        if (hoveredIdx === idx) {
          hoverX = ptr.x * 12;
          hoverY = ptr.y * 8;
          hoverRot = ptr.x * 0.032;
          hoverSq = 0.018;
        } else if (hoveredIdx >= 0 && Math.abs(hoveredIdx - idx) === 1) {
          hoverY = (idx < hoveredIdx ? -1 : 1) * 8;
        }

        const floatY = Math.sin(now * 0.0014 + idx * 0.95) * 2.0 * targetExplode;
        const targetX =
          spec.explodedDx * targetExplode * drawW +
          ptr.x * 15 * spec.depth * targetExplode +
          hoverX;
        const targetY =
          spec.explodedDy * targetExplode * drawH +
          floatY +
          ptr.y * 8 * spec.depth * targetExplode +
          hoverY;
        const targetRot =
          spec.explodedTilt * targetExplode +
          ptr.x * 0.018 * spec.depth * targetExplode +
          hoverRot;
        const targetScaleX = 1 + hoverSq * 0.72;
        const targetScaleY = 1 - hoverSq;

        if (!state.initialized) {
          state.x = targetX;
          state.y = targetY;
          state.rot = targetRot;
          state.scaleX = targetScaleX;
          state.scaleY = targetScaleY;
          state.initialized = true;
        } else if (targetExplode < 0.001 && explodeOverall < 0.001) {
          // Lock slices dead-flush together when stacked (= 0px seam against hero-burger.webp!)
          state.x = 0;
          state.y = 0;
          state.rot = 0;
          state.scaleX = 1;
          state.scaleY = 1;
        } else {
          state.x = damp(state.x, targetX, spec.softRate, dt);
          state.y = damp(state.y, targetY, spec.softRate, dt);
          state.rot = damp(state.rot, targetRot, spec.softRate * 0.92, dt);
          state.scaleX = damp(state.scaleX, targetScaleX, 8.5, dt);
          state.scaleY = damp(state.scaleY, targetScaleY, 8.5, dt);
        }

        const lx = centerX + globalShiftX + state.x;
        const ly = centerY + globalShiftY + state.y;

        // Track rendered slice bbox for mouse hover interaction
        prevLayerRectsRef.current[idx] = {
          x: lx - drawW / 2 + spec.x * sxScale,
          y: ly - drawH / 2 + spec.y * syScale,
          w: spec.w * sxScale,
          h: spec.h * syScale,
        };

        // Subtle shadow cast between floating slices during split
        if (idx < HERO_SLICES.length - 1 && targetExplode > 0.06) {
          ctx.save();
          const shadowAlpha = 0.12 * targetExplode;
          const rx = spec.w * sxScale * 0.42;
          const ry = Math.max(5, spec.h * syScale * 0.14);
          const syShadow = ly - drawH / 2 + (spec.y + spec.h) * syScale + 8 * targetExplode;
          const ig = ctx.createRadialGradient(lx, syShadow, rx * 0.1, lx, syShadow, rx);
          ig.addColorStop(0, `rgba(28, 19, 10, ${shadowAlpha.toFixed(3)})`);
          ig.addColorStop(1, 'rgba(28, 19, 10, 0)');
          ctx.translate(lx, syShadow);
          ctx.scale(1, ry / rx);
          ctx.fillStyle = ig;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(globalRot + state.rot);
        ctx.scale(
          state.scaleX * (1 + landingCushion * 0.8),
          state.scaleY * (1 - landingCushion),
        );

        // Soft ambient hero/floating shadow (strictly on slices when solid on dark hero or mid-air)
        if (targetExplode > 0.06) {
          ctx.shadowColor = 'rgba(26, 18, 10, 0.14)';
          ctx.shadowBlur = 14 * targetExplode;
          ctx.shadowOffsetY = 7 * targetExplode;
        } else if (handoffT < 0.96 && idx === HERO_SLICES.length - 1) {
          ctx.shadowColor = `rgba(0, 0, 0, ${(0.45 * (1 - handoffEased * 0.65)).toFixed(3)})`;
          ctx.shadowBlur = lerp(38, 16, handoffEased);
          ctx.shadowOffsetY = lerp(22, 9, handoffEased);
        }

        // Hidden 3D interior cap smoothly unfolds strictly behind its front slice right as the seam opens!
        const capAlpha = easeOutCubic(clamp01(targetExplode / 0.14));
        if (capImg && capImg.complete && capImg.naturalWidth > 0 && capAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = capAlpha;
          ctx.drawImage(
            capImg,
            -drawW / 2 + spec.capX * sxScale,
            -drawH / 2 + spec.capY * syScale,
            spec.capW * sxScale,
            spec.capH * syScale,
          );
          ctx.restore();
        }

        // Exact pixel-true slice directly from hero-burger.webp!
        ctx.drawImage(
          sliceImg,
          -drawW / 2 + spec.x * sxScale,
          -drawH / 2 + spec.y * syScale,
          spec.w * sxScale,
          spec.h * syScale,
        );
        ctx.restore();

        // Alternating editorial label + hairline leader aligned right to the slice center
        const labelEl = labelRefs.current[idx];
        if (labelEl) {
          const labelAlpha = computeLayerLabelAlpha(p, spec.splitDelay);
          if (isDesktop && labelAlpha > 0.01 && handoffT > 0.92) {
            const localX = lx - g.buildAreaLeft;
            const localY = ly - g.buildAreaTop + spec.anchorNormY * drawH;
            const anchorX = localX + spec.anchorNormX * drawW;
            const gap = 30;
            const finalX =
              spec.labelSide === 'right'
                ? Math.min(g.buildAreaW - 8, anchorX + gap)
                : Math.max(8, anchorX - gap);
            const slide = (1 - labelAlpha) * (spec.labelSide === 'right' ? 12 : -12);
            labelEl.style.opacity = labelAlpha.toFixed(3);
            labelEl.style.transform = `translate3d(${(finalX + slide).toFixed(1)}px, ${localY.toFixed(1)}px, 0) translate(${spec.labelSide === 'right' ? '0%' : '-100%'}, -50%)`;
          } else {
            labelEl.style.opacity = '0';
          }
        }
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
              : p < 0.955
                ? 'PLATING'
                : 'SERVED';
        statusTextRef.current.textContent = label;
      }
    },
    [measureGeometry],
  );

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
        y: 28,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform',
      });

      const st = ScrollTrigger.create({
        trigger: buildPin,
        start: 'top top',
        end: () => (window.innerWidth >= 1024 ? '+=4200' : '+=3000'),
        pin: true,
        scrub: 0.55,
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
                {HERO_SLICES.map((layer) => (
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
                    src={SITE_CONFIG.servedBoardFullSrc}
                    alt="UPCHUCK smash burger served on a walnut board with golden fries and house sauce"
                    className="max-h-[400px] w-auto object-contain"
                  />
                )}
                {reducedView === 'exploded' && (
                  <div className="flex w-full max-w-[360px] flex-col items-center gap-2.5">
                    {HERO_SLICES.map((layer) => (
                      <img
                        key={layer.id}
                        src={layer.src}
                        alt={layer.name}
                        className={`h-auto object-contain transition-opacity ${
                          highlightedLayer && highlightedLayer !== layer.id
                            ? 'opacity-30'
                            : 'opacity-100'
                        }`}
                        style={{ width: `${Math.round((layer.w / HERO_BASE_WIDTH) * 78)}%` }}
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
          <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 items-center gap-2 px-5 pb-4 pt-[72px] sm:px-8 lg:grid-cols-[0.76fr_1.54fr] lg:gap-4 lg:pb-16 lg:pt-24">
            <div ref={buildCopyRef} className="relative z-30 flex flex-col items-start will-change-transform">
              <p className="font-mono-label text-[11px] font-semibold text-[#D1382B]">
                {phase === 'build'
                  ? '№ 02 — The Build'
                  : phase === 'stack' || phase === 'plating'
                    ? '№ 03 — Back Together'
                    : '№ 04 — Served Hot'}
              </p>

              <h2 className="font-display mt-3 text-[clamp(2.2rem,4.05vw,3.9rem)] font-extrabold leading-[0.98] tracking-[-0.025em] text-[#171612]">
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
                  'Every burger is stacked in the exact same order, peeling apart smoothly with soft depth and rich detail.'}
                {(phase === 'stack' || phase === 'plating') &&
                  'Crown last, always. Melted golden cheddar hugs the lacy seared crust as the empty board slides in below.'}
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
                className="relative h-[44svh] min-h-[325px] w-full max-w-[880px] sm:h-[58svh] lg:h-[80svh] lg:min-h-[560px]"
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
                  {HERO_SLICES.map((layer, idx) => {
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
                <div className="relative z-30 mt-3 grid w-full max-w-[520px] grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E4DAC5] pt-3 lg:hidden">
                  {HERO_SLICES.map((layer) => (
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
