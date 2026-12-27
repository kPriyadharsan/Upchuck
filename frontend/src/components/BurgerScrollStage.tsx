import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { BURGER_LAYERS } from '../data/burgerLayers';
import { SITE_CONFIG } from '../data/siteConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

type StagePhase = 'build' | 'stack' | 'serve';

interface Particle {
  angle: number;
  radius: number;
  yBias: number;
  size: number;
  rotation: number;
  kind: 'sesame' | 'pepper' | 'herb';
  speed: number;
}

const PARTICLES: Particle[] = Array.from({ length: 42 }, (_, idx) => {
  const pseudo = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
  const r1 = pseudo - Math.floor(pseudo);
  const pseudo2 = Math.sin(idx * 93.9898 + 19.133) * 19283.1234;
  const r2 = pseudo2 - Math.floor(pseudo2);
  const pseudo3 = Math.sin(idx * 41.321 + 5.77) * 28172.44;
  const r3 = pseudo3 - Math.floor(pseudo3);
  const kinds: Particle['kind'][] = ['sesame', 'pepper', 'sesame', 'herb', 'pepper'];
  return {
    angle: r1 * Math.PI * 2,
    radius: 0.42 + r2 * 0.34,
    yBias: (r3 - 0.5) * 1.95,
    size: 2.2 + r1 * 3.8,
    rotation: r2 * Math.PI,
    kind: kinds[idx % kinds.length],
    speed: 0.6 + r3 * 0.9,
  };
});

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

function computeExplodeAmount(p: number): number {
  if (p < 0.1) return 0;
  if (p < 0.42) return easeInOutCubic(clamp01((p - 0.1) / 0.32));
  if (p < 0.56) return 1;
  if (p < 0.8) return 1 - easeInOutCubic(clamp01((p - 0.56) / 0.24));
  return 0;
}

function computeLabelOpacity(p: number): number {
  if (p < 0.31) return 0;
  if (p < 0.41) return easeOutCubic((p - 0.31) / 0.1);
  if (p < 0.56) return 1;
  if (p < 0.64) return 1 - easeOutCubic((p - 0.56) / 0.08);
  return 0;
}

function computeBoardReveal(p: number): number {
  if (p < 0.81) return 0;
  return easeInOutCubic(clamp01((p - 0.81) / 0.14));
}

function computePhase(p: number): StagePhase {
  if (p < 0.56) return 'build';
  if (p < 0.81) return 'stack';
  return 'serve';
}

interface BurgerScrollStageProps {
  onOpenOrder: () => void;
}

interface LoadedAssets {
  layers: (HTMLImageElement | null)[];
  assembled: HTMLImageElement | null;
  board: HTMLImageElement | null;
}

export function BurgerScrollStage({ onOpenOrder }: BurgerScrollStageProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const statusTextRef = useRef<HTMLSpanElement | null>(null);

  const progressRef = useRef(0);
  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0 });
  const phaseRef = useRef<StagePhase>('build');
  const layerCountRef = useRef(0);
  const assetsRef = useRef<LoadedAssets>({
    layers: BURGER_LAYERS.map(() => null),
    assembled: null,
    board: null,
  });

  const [phase, setPhase] = useState<StagePhase>('build');
  const [layerCount, setLayerCount] = useState<number>(0);
  const [assetsReady, setAssetsReady] = useState<boolean>(false);
  const [reducedView, setReducedView] = useState<'exploded' | 'stacked' | 'served'>('exploded');
  const [highlightedLayer, setHighlightedLayer] = useState<string | null>(null);

  // Preload all 8 ingredient layer images + assembled burger + served board
  useEffect(() => {
    let cancelled = false;
    let loaded = 0;
    const total = BURGER_LAYERS.length + 2;

    const markLoaded = () => {
      loaded += 1;
      if (!cancelled && loaded >= total) {
        setAssetsReady(true);
      }
    };

    BURGER_LAYERS.forEach((layer, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) {
          assetsRef.current.layers[idx] = img;
        }
        markLoaded();
      };
      img.onerror = markLoaded;
      img.src = layer.src;
    });

    const assembledImg = new Image();
    assembledImg.decoding = 'async';
    assembledImg.onload = () => {
      if (!cancelled) assetsRef.current.assembled = assembledImg;
      markLoaded();
    };
    assembledImg.onerror = markLoaded;
    assembledImg.src = SITE_CONFIG.heroBurgerSrc;

    const boardImg = new Image();
    boardImg.decoding = 'async';
    boardImg.onload = () => {
      if (!cancelled) assetsRef.current.board = boardImg;
      markLoaded();
    };
    boardImg.onerror = markLoaded;
    boardImg.src = SITE_CONFIG.servedBoardSrc;

    return () => {
      cancelled = true;
    };
  }, []);

  // Core high-DPI canvas frame renderer (called on rAF / scroll / resize)
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const p = progressRef.current;
    const explode = computeExplodeAmount(p);
    const labelAlpha = computeLabelOpacity(p);
    const boardReveal = computeBoardReveal(p);

    // Smooth pointer parallax easing
    const ptr = pointerRef.current;
    ptr.x += (ptr.targetX - ptr.x) * 0.1;
    ptr.y += (ptr.targetY - ptr.y) * 0.1;

    const isDesktop = width >= 660;
    const centerX = width * 0.5;
    const centerY = height * 0.5;

    // Responsive base unit sized so all 8 exploded layers breathe gracefully with labels
    const maxBurgerW = isDesktop ? Math.min(width * 0.48, 390) : Math.min(width * 0.64, 280);
    const maxExplodedSpan = height * (isDesktop ? 0.78 : 0.74);
    const unit = Math.min(maxBurgerW, maxExplodedSpan / 2.24);

    // Soft ambient studio glow + contact shadow beneath burger
    if (boardReveal < 0.99) {
      const shadowAlpha = (1 - boardReveal) * lerp(0.16, 0.08, explode);
      const shadowY = centerY + unit * lerp(0.46, 1.12, explode);
      const shadowRx = unit * lerp(0.56, 0.68, explode);
      const shadowRy = unit * lerp(0.085, 0.055, explode);
      const grad = ctx.createRadialGradient(
        centerX,
        shadowY,
        shadowRx * 0.08,
        centerX,
        shadowY,
        shadowRx,
      );
      grad.addColorStop(0, `rgba(23, 22, 18, ${shadowAlpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(23, 22, 18, 0)');
      ctx.save();
      ctx.translate(centerX, shadowY);
      ctx.scale(1, shadowRy / shadowRx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating sesame seeds, cracked black pepper & herb flecks radiating softly on explode
    if (explode > 0.02 && boardReveal < 0.9) {
      const pAlpha = explode * (1 - boardReveal) * 0.85;
      ctx.save();
      for (let i = 0; i < PARTICLES.length; i += 1) {
        const pt = PARTICLES[i];
        const spread = lerp(0.28, 1.0, explode);
        const px =
          centerX +
          Math.cos(pt.angle) * unit * pt.radius * (1.1 + spread * 0.36) +
          ptr.x * 16 * pt.speed;
        const py =
          centerY +
          pt.yBias * unit * (0.48 + explode * 0.52) +
          Math.sin(p * Math.PI * 3 + i) * 7 +
          ptr.y * 10 * pt.speed;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pt.rotation + explode * pt.speed * 0.6);
        ctx.globalAlpha = pAlpha * (pt.kind === 'sesame' ? 0.82 : 0.65);
        if (pt.kind === 'sesame') {
          ctx.fillStyle = '#E8C587';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 0.95, pt.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'herb') {
          ctx.fillStyle = '#5BA316';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 0.55, pt.size * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#332C24';
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    const assets = assetsRef.current;

    // Cross-fade seamlessly: intact crisp hero burger when tightly assembled -> 8 individual PNGs during separation!
    const layerBlend = clamp01(explode / 0.14);
    const stackedAssembledAlpha = (1 - layerBlend) * (1 - boardReveal);
    const stackLayersAlpha = layerBlend * (1 - boardReveal);

    if (assets.assembled && stackedAssembledAlpha > 0.01) {
      const targetW = unit * 1.05;
      const targetH = targetW * (assets.assembled.naturalHeight / assets.assembled.naturalWidth);
      const liftY = lerp(height * 0.03, 0, clamp01(p / 0.14));
      const scale = lerp(0.95, 1.0, clamp01(p / 0.14)) * lerp(1, 0.94, boardReveal);
      ctx.save();
      ctx.globalAlpha = stackedAssembledAlpha;
      ctx.translate(centerX + ptr.x * 10, centerY + liftY + ptr.y * 8);
      ctx.rotate(ptr.x * 0.02);
      ctx.scale(scale, scale);
      ctx.drawImage(assets.assembled, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();
    }

    // Render all 8 individual layers bottom-to-top so occlusion matches physical reality
    if (stackLayersAlpha > 0.01) {
      const drawOrder = BURGER_LAYERS.map((spec, idx) => ({ spec, idx })).sort(
        (a, b) => a.spec.zIndex - b.spec.zIndex,
      );

      for (const { spec, idx } of drawOrder) {
        const img = assets.layers[idx];
        if (!img || !img.complete || img.naturalWidth === 0) continue;

        const targetW = unit * spec.widthRatio;
        const targetH = targetW * (img.naturalHeight / img.naturalWidth);

        const offsetX = lerp(0, spec.explodedOffsetX, explode) * unit;
        const offsetY = lerp(spec.stackedOffsetY, spec.explodedOffsetY, explode) * unit;
        const tilt = spec.explodedTilt * explode + ptr.x * 0.022 * spec.depth;

        const lx = centerX + offsetX + ptr.x * 18 * spec.depth * (0.35 + explode * 0.65);
        const ly = centerY + offsetY + ptr.y * 12 * spec.depth * (0.35 + explode * 0.65);

        ctx.save();
        ctx.globalAlpha = stackLayersAlpha;
        ctx.translate(lx, ly);
        ctx.rotate(tilt);
        if (explode > 0.08) {
          ctx.shadowColor = 'rgba(23, 22, 18, 0.16)';
          ctx.shadowBlur = 18 * explode;
          ctx.shadowOffsetY = 10 * explode;
        }
        ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();

        // Sync floating editorial HTML label position on desktop seamlessly to live canvas layer!
        const labelEl = labelRefs.current[idx];
        if (labelEl) {
          if (isDesktop && labelAlpha > 0.01) {
            const anchorScreenX = lx + targetW * spec.anchorX;
            const labelOffsetX = spec.labelSide === 'right' ? 42 : -42;
            const finalX =
              spec.labelSide === 'right'
                ? Math.min(width - 14, anchorScreenX + labelOffsetX)
                : Math.max(14, anchorScreenX + labelOffsetX);
            const slide = (1 - labelAlpha) * (spec.labelSide === 'right' ? 14 : -14);
            labelEl.style.opacity = labelAlpha.toFixed(3);
            labelEl.style.transform = `translate3d(${(finalX + slide).toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(${spec.labelSide === 'right' ? '0%' : '-100%'}, -50%)`;
            labelEl.style.pointerEvents = labelAlpha > 0.4 ? 'auto' : 'none';
          } else {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          }
        }
      }
    } else {
      labelRefs.current.forEach((el) => {
        if (el) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      });
    }

    // Final stage: Served on dark walnut board with golden fries & sauce ramekin
    if (assets.board && boardReveal > 0.01) {
      const boardW = Math.min(width * 0.94, 720);
      const boardH = boardW * (assets.board.naturalHeight / assets.board.naturalWidth);
      const scale = lerp(0.88, 1.0, boardReveal);
      const riseY = lerp(34, 0, boardReveal);
      ctx.save();
      ctx.globalAlpha = boardReveal;
      ctx.translate(centerX + ptr.x * 8, centerY + riseY + height * 0.03 + ptr.y * 5);
      ctx.scale(scale, scale);
      ctx.drawImage(assets.board, -boardW / 2, -boardH / 2, boardW, boardH);
      ctx.restore();
    }

    // Update thin bottom linear progress bar without React re-render
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamp01(p).toFixed(4)})`;
    }
    if (statusTextRef.current) {
      const label =
        p < 0.56
          ? `LAYER ${String(Math.round(clamp01(explode) * 8)).padStart(2, '0')} / 08`
          : p < 0.81
            ? 'STACKING'
            : p < 0.94
              ? 'PLATING'
              : 'SERVED';
      statusTextRef.current.textContent = label;
    }
  }, []);

  // GSAP ScrollTrigger pinned choreography + smooth pointer parallax rAF loop
  useEffect(() => {
    if (reducedMotion) return;

    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;

    let rafId = 0;
    const tick = () => {
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: () => (window.innerWidth >= 1024 ? '+=3400' : '+=2400'),
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          const nextPhase = computePhase(p);
          if (nextPhase !== phaseRef.current) {
            phaseRef.current = nextPhase;
            setPhase(nextPhase);
          }

          const nextCount = Math.round(computeExplodeAmount(p) * 8);
          if (nextCount !== layerCountRef.current) {
            layerCountRef.current = nextCount;
            setLayerCount(nextCount);
          }
        },
      });
    }, wrapper);

    const resizeObserver = new ResizeObserver(() => {
      drawFrame();
    });
    if (canvasRef.current) {
      resizeObserver.observe(canvasRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      ctx.revert();
    };
  }, [drawFrame, reducedMotion]);

  // Trigger immediate redraw when assets finish loading
  useEffect(() => {
    if (assetsReady && !reducedMotion) {
      drawFrame();
    }
  }, [assetsReady, drawFrame, reducedMotion]);

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
    pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
  };

  // Reduced-motion accessible alternative (no pinned scroll lock, crisp interactive layer view)
  if (reducedMotion) {
    return (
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
              <h2 className="font-display mt-3 text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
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
                  className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    reducedView === mode
                      ? 'bg-[#171612] text-[#FBF7EE]'
                      : 'border border-[#171612]/20 text-[#171612] hover:bg-[#171612]/8'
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
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                    highlightedLayer === layer.id
                      ? 'border-[#171612] bg-[#F4B829]/25'
                      : 'border-[#E4DAC5] bg-[#FBF7EE] hover:border-[#171612]/40'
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
                  src={SITE_CONFIG.servedBoardSrc}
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
                      className={`h-auto object-contain transition-opacity duration-200 ${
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
    );
  }

  return (
    <div ref={wrapperRef} id="build" className="relative z-10 -mt-10 bg-[#FBF7EE] pt-10">
      <section
        ref={stageRef}
        data-nav-theme="light"
        aria-label="Interactive eight-layer burger breakdown"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#FBF7EE] text-[#171612]"
      >
        <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 items-center gap-4 px-5 pb-14 pt-20 sm:px-8 lg:grid-cols-[0.82fr_1.48fr] lg:gap-6 lg:pb-16 lg:pt-24">
          {/* Left editorial copy column */}
          <div className="relative z-20 flex flex-col items-start">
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

            <p className="mt-4 max-w-[330px] text-sm leading-relaxed text-[#5C574D] sm:text-base">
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

          {/* Center-right Canvas + Alternating floating ingredient labels */}
          <div className="relative flex w-full flex-col items-center">
            <div className="relative h-[54svh] min-h-[380px] w-full max-w-[820px] sm:h-[62svh] lg:h-[78svh] lg:min-h-[540px]">
              <canvas
                ref={canvasRef}
                data-cursor="active"
                aria-label="Scroll-driven interactive eight-layer smash burger animation"
                className="h-full w-full block"
              />

              {/* Subtle loading state before WebP assets decode */}
              {!assetsReady && (
                <div
                  aria-live="polite"
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FBF7EE]"
                >
                  <img
                    src={SITE_CONFIG.heroBurgerSrc}
                    alt="Loading UPCHUCK interactive burger"
                    className="h-44 w-auto object-contain opacity-45"
                  />
                  <span className="font-mono-label text-[10px] text-[#5C574D]">
                    Preparing 8 layers...
                  </span>
                </div>
              )}

              {/* Desktop minimal floating ingredient labels with leader dot & hairline */}
              <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
                {BURGER_LAYERS.map((layer, idx) => {
                  const isRight = layer.labelSide === 'right';
                  return (
                    <div
                      key={layer.id}
                      ref={(el) => {
                        labelRefs.current[idx] = el;
                      }}
                      className="absolute left-0 top-0 opacity-0 will-change-transform"
                      style={{ transition: 'none' }}
                    >
                      <div
                        className={`flex items-center gap-2.5 whitespace-nowrap ${
                          isRight ? 'flex-row' : 'flex-row-reverse'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full ring-4 ring-[#FBF7EE]"
                          style={{ backgroundColor: layer.accentColor }}
                        />
                        <span className="h-px w-8 bg-[#171612]/25" />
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
                          <span className="block max-w-[165px] whitespace-normal text-[11px] leading-snug text-[#5C574D]">
                            {layer.note}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile/tablet clean numbered legend grid (never overflows horizontally!) */}
            {layerCount >= 4 && phase === 'build' && (
              <div className="mt-1 grid w-full max-w-[520px] grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E4DAC5] pt-3 lg:hidden">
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
        <div className="mx-auto flex w-full max-w-[1380px] items-center gap-4 px-5 pb-5 sm:px-8 sm:pb-6">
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
  );
}
