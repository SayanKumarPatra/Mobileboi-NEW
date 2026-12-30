import type { LucideIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  createGlassLensDisplacementMap,
  createGlassLensSpecularMap,
} from '../../utils/glassSurface.ts';

export type LiquidCustomIcon = 'home' | 'search' | 'library' | 'download' | 'profile';

export interface FloatingNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  customIcon?: LiquidCustomIcon;
  isCenter?: boolean;
  isActive?: (pathname: string, search: string) => boolean;
}

interface MobileBottomNavProps {
  items: FloatingNavItem[];
  ariaLabel: string;
  hideAt?: 'md' | 'lg';
}

// Compact flush-bottom geometry with smooth liquid center wave crest
const CONTAINER_H = 78;
const PILL_TOP = 20;
const PILL_H = 58;
const TOP_R = 20;
const CREST_Y = 2;

// Spring physics constants (spec: stiffness 380, damping 30, mass 0.8)
const SPRING_STIFFNESS = 380;
const SPRING_DAMPING = 30;
const SPRING_MASS = 0.8;

/** Generates a squircle continuous-curvature displacement map using GlassSurface's roundBox + bendAt math. */
function createLensDisplacementMap(): string {
  return createGlassLensDisplacementMap(192, 128, 30, 1);
}

/** Builds one seamless SVG path for a full-width flush-bottom bar + rising liquid center wave. */
function buildLiquidBarPath(width: number): { full: string; topRim: string; waveHalf: number } {
  const w = Math.max(240, width);
  const cx = w / 2;
  const hw = Math.min(48, Math.max(40, w * 0.135));
  const top = PILL_TOP;
  const bottom = CONTAINER_H;
  const r = TOP_R;

  const xL = cx - hw;
  const xR = cx + hw;
  const c1L = cx - hw * 0.61;
  const c2L = cx - hw * 0.42;
  const c2R = cx + hw * 0.42;
  const c1R = cx + hw * 0.61;

  const full = [
    `M 0 ${bottom}`,
    `L 0 ${top + r}`,
    `A ${r} ${r} 0 0 1 ${r} ${top}`,
    `L ${xL.toFixed(2)} ${top}`,
    `C ${c1L.toFixed(2)} ${top} ${c2L.toFixed(2)} ${CREST_Y} ${cx.toFixed(2)} ${CREST_Y}`,
    `C ${c2R.toFixed(2)} ${CREST_Y} ${c1R.toFixed(2)} ${top} ${xR.toFixed(2)} ${top}`,
    `L ${(w - r).toFixed(2)} ${top}`,
    `A ${r} ${r} 0 0 1 ${w} ${top + r}`,
    `L ${w} ${bottom}`,
    'Z',
  ].join(' ');

  const topRim = [
    `M 0.8 ${(top + r).toFixed(2)}`,
    `A ${r} ${r} 0 0 1 ${r} ${top}`,
    `L ${xL.toFixed(2)} ${top}`,
    `C ${c1L.toFixed(2)} ${top} ${c2L.toFixed(2)} ${CREST_Y} ${cx.toFixed(2)} ${CREST_Y}`,
    `C ${c2R.toFixed(2)} ${CREST_Y} ${c1R.toFixed(2)} ${top} ${xR.toFixed(2)} ${top}`,
    `L ${(w - r).toFixed(2)} ${top}`,
    `A ${r} ${r} 0 0 1 ${(w - 0.8).toFixed(2)} ${(top + r).toFixed(2)}`,
  ].join(' ');

  return { full, topRim, waveHalf: hw };
}

/** Crisp rounded outline SVG icons aligned with MobileBoi's reference navigation bar style. */
function renderItemIcon(item: FloatingNavItem, active: boolean, className: string) {
  const strokeWidth = active ? '2.1' : '1.9';

  if (item.customIcon === 'home') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M10.55 4.45Q12 3.25 13.45 4.45L18.8 8.95Q20 9.95 20 11.5V17.7Q20 20.1 17.6 20.1H15.3Q14.6 20.1 14.6 19.4V16.6A2.6 2.6 0 0 0 9.4 16.6V19.4Q9.4 20.1 8.7 20.1H6.4Q4 20.1 4 17.7V11.5Q4 9.95 5.2 8.95Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.customIcon === 'search') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="10.8"
          cy="10.8"
          r="5.9"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.25 15.25 19.6 19.6"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.customIcon === 'library') {
    return (
      <img
        src="/assets/aistudio/logo-center-btn.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={className}
      />
    );
  }

  if (item.customIcon === 'download') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M13.3 3.7H7.9A2.4 2.4 0 0 0 5.5 6.1V17.9A2.4 2.4 0 0 0 7.9 20.3H16.1A2.4 2.4 0 0 0 18.5 17.9V9.1Q18.5 8.45 18.05 8L14.2 4.15Q13.75 3.7 13.3 3.7Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13.3 3.9V7.1A1.8 1.8 0 0 0 15.1 8.9H18.3"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 10.9V16.6"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.45 14.15 12 16.7 14.55 14.15"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.customIcon === 'profile') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="7.9"
          r="3.6"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.2 19.6c.8-3.2 3.55-5.05 6.8-5.05s6 1.85 6.8 5.05"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const FallbackIcon = item.icon;
  return <FallbackIcon className={className} strokeWidth={active ? 2.1 : 1.9} aria-hidden="true" />;
}

interface SpringState {
  x: number;
  vx: number;
  targetX: number;
  w: number;
  vw: number;
  targetW: number;
  h: number;
  vh: number;
  targetH: number;
  y: number;
  vy: number;
  targetY: number;
  opacity: number;
  vOpacity: number;
  targetOpacity: number;
  lift: number;
  vLift: number;
  targetLift: number;
}

export function MobileBottomNav({ items, ariaLabel, hideAt = 'md' }: MobileBottomNavProps) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const rawFilterId = useId();
  const filterId = `mb-liquid-refract-${rawFilterId.replace(/:/g, '')}`;
  const hideClass = hideAt === 'lg' ? 'lg:hidden' : 'md:hidden';

  const containerRef = useRef<HTMLDivElement>(null);
  const restPillRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const mirrorScaleRef = useRef<HTMLDivElement>(null);
  const blueBounceRef = useRef<HTMLDivElement>(null);
  const pointerGlowRef = useRef<HTMLDivElement>(null);
  const lensShellRef = useRef<HTMLDivElement>(null);
  const lensSpecImgRef = useRef<HTMLImageElement>(null);

  const [barWidth, setBarWidth] = useState(366);
  const [dispMapUrl, setDispMapUrl] = useState('');
  const [specLightUrl, setSpecLightUrl] = useState('');
  const [specDarkUrl, setSpecDarkUrl] = useState('');
  const [useSvgRefraction, setUseSvgRefraction] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDraggingState, setIsDraggingState] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Measure actual rendered floating pill width cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 120) setBarWidth(Math.round(w));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build GlassSurface squircle displacement & specular gleam textures + track theme
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);

    const checkDark = () =>
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    checkDark();
    const themeObserver = new MutationObserver(checkDark);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    setSpecLightUrl(createGlassLensSpecularMap(240, 160, -18, false));
    setSpecDarkUrl(createGlassLensSpecularMap(240, 160, -18, true));

    const ua = navigator.userAgent;
    const isSafariOnly = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/.test(ua);
    const isLowMemory =
      typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number' &&
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2;

    if (!isSafariOnly && !isLowMemory && !mq.matches) {
      setDispMapUrl(createLensDisplacementMap());
      setUseSvgRefraction(true);
    }

    return () => {
      mq.removeEventListener?.('change', onChange);
      themeObserver.disconnect();
    };
  }, []);

  const itemCount = items.length;
  const activeIndex = useMemo(() => {
    const idx = items.findIndex((item) =>
      item.isActive ? item.isActive(pathname, search) : pathname === item.to,
    );
    return idx >= 0 ? idx : 0;
  }, [items, pathname, search]);

  const tabWidth = barWidth / Math.max(1, itemCount);
  const centerBtnSize = barWidth < 332 ? 42 : barWidth < 368 ? 44 : 46;
  const centerBtnTop = barWidth < 332 ? 7 : barWidth < 368 ? 6 : 5;
  const isCompact = barWidth < 338;

  // Only the 4 outer tabs (2 left, 2 right) host the sliding Liquid Glass lens
  const sideIndices = useMemo(
    () => items.map((item, idx) => (item.isCenter ? -1 : idx)).filter((idx) => idx >= 0),
    [items],
  );
  const isCenterActive = Boolean(items[activeIndex]?.isCenter);

  const restLensW = useMemo(
    () => Math.min(82, Math.max(58, tabWidth * 1.04)),
    [tabWidth],
  );
  const restLensH = 50;
  const dragLensH = 54;

  const getTabCenterX = useCallback(
    (index: number) => (index + 0.5) * tabWidth,
    [tabWidth],
  );

  const getWaveFactor = useCallback(
    (x: number) => {
      const barMid = barWidth / 2;
      const waveRadius = Math.max(1, tabWidth * 0.96);
      const normDist = Math.abs(x - barMid) / waveRadius;
      return normDist < 1 ? 0.5 * (1 + Math.cos(normDist * Math.PI)) : 0;
    },
    [barWidth, tabWidth],
  );

  const findNearestIndex = useCallback(
    (rawX: number) => {
      if (itemCount === 0) return 0;
      let best = 0;
      let bestDist = Infinity;
      for (let idx = 0; idx < itemCount; idx++) {
        const d = Math.abs(getTabCenterX(idx) - rawX);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      }
      return best;
    },
    [getTabCenterX, itemCount],
  );

  const getLensTopForState = useCallback(
    (dragging: boolean, x?: number) => {
      if (!dragging) return PILL_TOP + (PILL_H - restLensH) / 2;
      const wf = typeof x === 'number' ? getWaveFactor(x) : 0;
      return PILL_TOP + 2 - wf * (PILL_TOP - CREST_Y - 1);
    },
    [getWaveFactor],
  );

  const initialLensIndex = isCenterActive ? (sideIndices[0] ?? 0) : activeIndex;

  const springRef = useRef<SpringState>({
    x: getTabCenterX(initialLensIndex),
    vx: 0,
    targetX: getTabCenterX(initialLensIndex),
    w: restLensW,
    vw: 0,
    targetW: restLensW,
    h: restLensH,
    vh: 0,
    targetH: restLensH,
    y: getLensTopForState(false),
    vy: 0,
    targetY: getLensTopForState(false),
    opacity: isCenterActive ? 0 : 1,
    vOpacity: 0,
    targetOpacity: isCenterActive ? 0 : 1,
    lift: 0,
    vLift: 0,
    targetLift: 0,
  });

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    dragging: boolean;
    suppressClick: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    dragging: false,
    suppressClick: false,
  });

  const applyLensDOM = useCallback(() => {
    const s = springRef.current;
    const restPill = restPillRef.current;
    const lens = lensRef.current;
    const mirror = mirrorRef.current;
    const mirrorScale = mirrorScaleRef.current;
    const bounce = blueBounceRef.current;
    const shell = lensShellRef.current;
    const specImg = lensSpecImgRef.current;
    if (!lens || !mirror || !mirrorScale) return;

    const lift = Math.max(0, Math.min(1.25, s.lift));
    const liftClamped = Math.min(1, lift);

    // Smooth raised-cosine wave height right along the center crest (water rising over Library)
    const barMid = barWidth / 2;
    const waveFactor = getWaveFactor(s.x);
    const localWaveTop = PILL_TOP - (PILL_TOP - CREST_Y) * waveFactor;

    // Strictly clamp rendered pill/lens coordinates inside the bar's local wave silhouette
    const maxW = Math.max(40, barWidth - 6);
    const renderW = Math.min(s.w, maxW);
    const maxLocalH = Math.max(40, CONTAINER_H - localWaveTop - 3);
    const renderH = Math.min(s.h, maxLocalH);
    const left = Math.max(3, Math.min(barWidth - renderW - 3, s.x - renderW / 2));
    const top = Math.max(localWaveTop + 2, Math.min(CONTAINER_H - renderH - 2, s.y));
    const centerX = left + renderW / 2;
    const centerY = top + renderH / 2;

    // Keep the moving glass lens 100% visible as it glides smoothly up over the Library wave crest.
    // At rest (lift ≈ 0), hide the flat rest pill when over the center button so the royal-blue logo stays crisp.
    const distFromCenter = Math.abs(centerX - barMid);
    const restCenterMask = Math.max(
      0,
      Math.min(1, (distFromCenter - tabWidth * 0.34) / (tabWidth * 0.42)),
    );
    const effectiveOpacity = Math.max(0, Math.min(1, s.opacity));

    // At rest (lift ≈ 0): calm flat pill sits cleanly behind razor-sharp side icons.
    // While pressing or dragging (lift → 1): flat pill yields smoothly to the rising liquid glass water wave.
    const glassBlend = Math.min(1, liftClamped * 1.15);
    const restOpacity = Math.max(0, Math.min(1, effectiveOpacity * restCenterMask * (1 - glassBlend)));
    const glassOpacity = Math.max(0, Math.min(1, effectiveOpacity * glassBlend));

    if (restPill) {
      restPill.style.width = `${renderW.toFixed(2)}px`;
      restPill.style.height = `${renderH.toFixed(2)}px`;
      restPill.style.opacity = restOpacity.toFixed(3);
      restPill.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
      restPill.style.visibility = restOpacity < 0.005 ? 'hidden' : 'visible';
    }

    // Gentle elastic horizontal stretch strictly capped so the glass never spills outside the bar
    const speedNorm = Math.min(1, Math.abs(s.vx) / 900);
    const stretchX = 1 + speedNorm * 0.035;
    const stretchY = 1 - speedNorm * 0.025;
    const popScale = 0.96 + 0.04 * Math.max(0, Math.min(1, s.opacity));

    lens.style.width = `${renderW.toFixed(2)}px`;
    lens.style.height = `${renderH.toFixed(2)}px`;
    lens.style.opacity = glassOpacity.toFixed(3);
    lens.style.visibility = glassOpacity < 0.005 ? 'hidden' : 'visible';
    lens.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0) scale(${(popScale * stretchX).toFixed(3)}, ${(popScale * stretchY).toFixed(3)})`;
    lens.style.setProperty('--glass-lift', liftClamped.toFixed(3));

    // Keep cloned mirror locked pixel-for-pixel directly over the real nav strip beneath
    mirror.style.transform = `translate3d(${(-left).toFixed(2)}px, ${(-top).toFixed(2)}px, 0)`;
    // Optical dome magnification engages strongly like a real thick glass drop (matching reference image)
    const mag = 1.0 + liftClamped * 0.16;
    mirrorScale.style.transformOrigin = `${centerX.toFixed(2)}px ${centerY.toFixed(2)}px`;
    mirrorScale.style.transform = `scale(${mag.toFixed(3)})`;

    // Directional soft blue bounce light caught inside the glass facing the center button
    if (bounce) {
      const dx = barMid - s.x;
      const absDx = Math.abs(dx);
      const proximity = Math.max(0, 1 - absDx / (tabWidth * 1.9));
      const sideX = dx < 0 ? 12 : dx > 0 ? 88 : 50;
      const alpha = ((0.04 + proximity * 0.14) * liftClamped).toFixed(3);
      bounce.style.background = `radial-gradient(ellipse 56% 72% at ${sideX}% 42%, rgba(65, 115, 255, ${alpha}) 0%, rgba(120, 165, 255, ${(Number(alpha) * 0.32).toFixed(3)}) 48%, rgba(255, 255, 255, 0) 100%)`;
    }

    if (shell) {
      shell.dataset.lifted = liftClamped > 0.08 ? '1' : '0';
    }

    if (specImg) {
      specImg.style.opacity = Math.min(0.96, liftClamped * 0.96).toFixed(2);
    }
  }, [barWidth, getWaveFactor, tabWidth]);

  const startSpringLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const step = (now: number) => {
      const rawDt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      const dt = Math.min(0.032, Math.max(0.001, rawDt));
      const s = springRef.current;

      if (reducedMotion) {
        s.x = s.targetX;
        s.vx = 0;
        s.w = s.targetW;
        s.vw = 0;
        s.h = s.targetH;
        s.vh = 0;
        s.y = s.targetY;
        s.vy = 0;
        s.opacity = s.targetOpacity;
        s.vOpacity = 0;
        s.lift = s.targetLift;
        s.vLift = 0;
        applyLensDOM();
        rafRef.current = null;
        return;
      }

      const integrate = (pos: number, vel: number, target: number, stiff: number, damp: number) => {
        const force = -stiff * (pos - target) - damp * vel;
        const acc = force / SPRING_MASS;
        const nextVel = vel + acc * dt;
        const nextPos = pos + nextVel * dt;
        return [nextPos, nextVel] as const;
      };

      const isDrag = pointerStateRef.current.dragging;
      const posStiff = isDrag ? 720 : SPRING_STIFFNESS;
      const posDamp = isDrag ? 42 : SPRING_DAMPING;

      [s.x, s.vx] = integrate(s.x, s.vx, s.targetX, posStiff, posDamp);
      [s.w, s.vw] = integrate(s.w, s.vw, s.targetW, 420, 32);
      [s.h, s.vh] = integrate(s.h, s.vh, s.targetH, 420, 32);
      [s.y, s.vy] = integrate(s.y, s.vy, s.targetY, 390, 30);
      [s.opacity, s.vOpacity] = integrate(s.opacity, s.vOpacity, s.targetOpacity, 460, 34);
      [s.lift, s.vLift] = integrate(s.lift, s.vLift, s.targetLift, 360, 26);

      applyLensDOM();

      const settled =
        Math.abs(s.x - s.targetX) < 0.15 &&
        Math.abs(s.vx) < 0.4 &&
        Math.abs(s.w - s.targetW) < 0.15 &&
        Math.abs(s.h - s.targetH) < 0.15 &&
        Math.abs(s.y - s.targetY) < 0.15 &&
        Math.abs(s.opacity - s.targetOpacity) < 0.008 &&
        Math.abs(s.lift - s.targetLift) < 0.008;

      if (settled && !isDrag) {
        s.x = s.targetX;
        s.vx = 0;
        s.w = s.targetW;
        s.vw = 0;
        s.h = s.targetH;
        s.vh = 0;
        s.y = s.targetY;
        s.vy = 0;
        s.opacity = s.targetOpacity;
        s.vOpacity = 0;
        s.lift = s.targetLift;
        s.vLift = 0;
        applyLensDOM();
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [applyLensDOM, reducedMotion]);

  // Sync lens strictly to the 4 side tabs; smoothly hide when center Library tab is active
  useEffect(() => {
    if (pointerStateRef.current.dragging) return;
    const s = springRef.current;
    if (isCenterActive) {
      s.targetOpacity = 0;
      s.targetW = restLensW * 0.94;
      s.targetH = restLensH - 4;
      s.targetY = getLensTopForState(false);
    } else {
      const cx = getTabCenterX(activeIndex);
      if (s.opacity < 0.08) {
        // Bloom directly onto the newly selected side tab without sliding across the center button
        s.x = cx;
        s.vx = 0;
      }
      s.targetX = cx;
      s.targetW = restLensW;
      s.targetH = restLensH;
      s.targetY = getLensTopForState(false);
      s.targetOpacity = 1;
    }
    startSpringLoop();
  }, [activeIndex, getLensTopForState, getTabCenterX, isCenterActive, restLensW, startSpringLoop]);

  // Initial DOM paint & cleanup
  useEffect(() => {
    applyLensDOM();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [applyLensDOM]);

  const clampToBarBounds = useCallback(
    (rawX: number, lensW: number) => {
      const halfW = lensW / 2;
      const minX = halfW + 3;
      const maxX = Math.max(minX, barWidth - halfW - 3);
      return Math.max(minX, Math.min(maxX, rawX));
    },
    [barWidth],
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const ps = pointerStateRef.current;

      ps.active = true;
      ps.pointerId = e.pointerId;
      ps.startX = localX;
      ps.startY = e.clientY;
      ps.lastX = localX;
      ps.lastTime = performance.now();
      ps.velocityX = 0;
      ps.dragging = false;
      ps.suppressClick = false;

      // Update pointer-following interactive glass surface highlight
      if (pointerGlowRef.current) {
        const localY = Math.max(0, Math.min(CONTAINER_H, e.clientY - rect.top));
        pointerGlowRef.current.style.opacity = '1';
        pointerGlowRef.current.style.background = `radial-gradient(120px 64px at ${localX.toFixed(1)}px ${localY.toFixed(1)}px, rgba(255, 255, 255, 0.34) 0%, rgba(165, 205, 255, 0.12) 45%, rgba(255, 255, 255, 0) 100%)`;
      }

      // Smooth liquid glass lift on initial touch (including rising seamlessly over the center Library button)
      const touchedIdx = Math.max(0, Math.min(itemCount - 1, Math.floor(localX / tabWidth)));
      const s = springRef.current;
      const touchX = getTabCenterX(touchedIdx);
      const wf = getWaveFactor(touchX);
      const holdW = wf > 0.5
        ? Math.min(72, Math.max(64, tabWidth * 0.94))
        : Math.min(restLensW * 1.06, barWidth * 0.25);
      const holdH = dragLensH + wf * 15;
      if (s.opacity < 0.08) {
        s.x = clampToBarBounds(touchX, holdW);
        s.vx = 0;
        s.targetX = s.x;
        s.y = getLensTopForState(true, s.x);
      }
      s.targetW = holdW;
      s.targetH = holdH;
      s.targetY = getLensTopForState(true, s.targetX);
      s.targetOpacity = 1;
      s.targetLift = 1;
      startSpringLoop();
    },
    [barWidth, clampToBarBounds, getLensTopForState, getTabCenterX, getWaveFactor, itemCount, restLensW, startSpringLoop, tabWidth],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const ps = pointerStateRef.current;
      if (!ps.active || ps.pointerId !== e.pointerId) return;
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const dx = localX - ps.startX;
      const dy = e.clientY - ps.startY;

      if (!ps.dragging) {
        // Preserve normal vertical page scroll if user drags vertically
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          ps.active = false;
          ps.pointerId = null;
          if (pointerGlowRef.current) {
            pointerGlowRef.current.style.opacity = '0';
          }
          const s = springRef.current;
          s.targetLift = 0;
          if (isCenterActive) {
            s.targetOpacity = 0;
          } else {
            const cx = getTabCenterX(activeIndex);
            s.targetX = cx;
            s.targetW = restLensW;
            s.targetH = restLensH;
            s.targetY = getLensTopForState(false);
            s.targetOpacity = 1;
          }
          startSpringLoop();
          return;
        }
        if (Math.abs(dx) > 8) {
          ps.dragging = true;
          ps.suppressClick = true;
          setIsDraggingState(true);
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors on synthetic events
          }
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = Math.max(4, now - ps.lastTime);
      const instantVx = ((localX - ps.lastX) / dt) * 1000;
      ps.velocityX = ps.velocityX * 0.55 + instantVx * 0.45;
      ps.lastX = localX;
      ps.lastTime = now;

      // Water-like wave morph: rises smoothly up over the center Library button and flows back down onto side tabs
      const speedFactor = Math.min(1, Math.abs(ps.velocityX) / 900);
      const rawCenterX = clampToBarBounds(localX, restLensW);
      const wf = getWaveFactor(rawCenterX);
      const sideW = Math.min(restLensW * (1.06 + speedFactor * 0.06), barWidth * 0.26);
      const centerW = Math.min(72, Math.max(64, tabWidth * 0.94));
      const dynamicW = sideW * (1 - wf) + centerW * wf;
      const dynamicH = dragLensH - speedFactor * 2 * (1 - wf) + wf * 15;
      const clampedX = clampToBarBounds(localX, dynamicW);
      const waveTopY = getLensTopForState(true, clampedX);

      const s = springRef.current;
      s.targetX = clampedX;
      s.targetW = dynamicW;
      s.targetH = dynamicH;
      s.targetY = waveTopY;
      s.targetOpacity = 1;
      s.targetLift = 1;

      if (pointerGlowRef.current) {
        const localY = Math.max(0, Math.min(CONTAINER_H, e.clientY - rect.top));
        pointerGlowRef.current.style.opacity = '1';
        pointerGlowRef.current.style.background = `radial-gradient(128px 68px at ${clampedX.toFixed(1)}px ${localY.toFixed(1)}px, rgba(255, 255, 255, 0.36) 0%, rgba(165, 205, 255, 0.14) 45%, rgba(255, 255, 255, 0) 100%)`;
      }

      // Highlight whichever tab the liquid glass wave is currently over (including center Library)
      const nearestIdx = findNearestIndex(clampedX);
      setHoveredIndex(nearestIdx);

      startSpringLoop();
    },
    [
      activeIndex,
      barWidth,
      clampToBarBounds,
      findNearestIndex,
      getLensTopForState,
      getTabCenterX,
      getWaveFactor,
      isCenterActive,
      restLensW,
      startSpringLoop,
      tabWidth,
    ],
  );

  const finishGesture = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const ps = pointerStateRef.current;
      if (!ps.active || (ps.pointerId !== null && ps.pointerId !== e.pointerId)) return;

      const el = containerRef.current;
      if (el && ps.pointerId !== null) {
        try {
          if (el.hasPointerCapture(ps.pointerId)) el.releasePointerCapture(ps.pointerId);
        } catch {
          // Ignore
        }
      }

      const wasDragging = ps.dragging;
      const vx = ps.velocityX;
      ps.active = false;
      ps.pointerId = null;
      ps.dragging = false;
      setIsDraggingState(false);
      setHoveredIndex(null);

      const s = springRef.current;
      s.targetLift = 0;
      if (pointerGlowRef.current) {
        pointerGlowRef.current.style.opacity = '0';
      }

      if (wasDragging && !cancelled) {
        // Snap smoothly to any of the 5 tabs (including rising over and selecting center Library)
        const projectedX = s.targetX + vx * 0.085;
        const targetIndex = findNearestIndex(projectedX);
        const target = items[targetIndex];
        const cx = getTabCenterX(targetIndex);
        s.targetX = cx;
        s.targetW = restLensW;
        s.targetH = restLensH;
        s.targetY = getLensTopForState(false);
        s.targetOpacity = target?.isCenter ? 0 : 1;
        startSpringLoop();

        if (target && targetIndex !== activeIndex) {
          navigate(target.to);
        }
        window.setTimeout(() => {
          pointerStateRef.current.suppressClick = false;
        }, 60);
      } else {
        if (isCenterActive) {
          s.targetOpacity = 0;
        } else {
          const cx = getTabCenterX(activeIndex);
          s.targetX = cx;
          s.targetW = restLensW;
          s.targetH = restLensH;
          s.targetY = getLensTopForState(false);
          s.targetOpacity = 1;
        }
        startSpringLoop();
        if (cancelled) {
          pointerStateRef.current.suppressClick = false;
        }
      }
    },
    [
      activeIndex,
      findNearestIndex,
      getLensTopForState,
      getTabCenterX,
      isCenterActive,
      items,
      navigate,
      restLensW,
      startSpringLoop,
    ],
  );

  const barPath = useMemo(() => buildLiquidBarPath(barWidth), [barWidth]);

  /** Renders the 5-item row (shared cleanly between the interactive layer and the optical lens mirror). */
  const renderItemsRow = (isMirror: boolean) => (
    <ul
      className="relative grid h-full grid-cols-5 items-stretch"
      style={{ height: `${CONTAINER_H}px` }}
      aria-hidden={isMirror || undefined}
    >
      {items.map((item, index) => {
        const active = item.isActive
          ? item.isActive(pathname, search)
          : pathname === item.to;
        const isHighlighted = isMirror && hoveredIndex === index && isDraggingState;
        const visualActive = active || isHighlighted;

        const useCyanRestActive = !isMirror && !isDraggingState && active && !item.isCenter;
        const labelClass = `mt-[2px] whitespace-nowrap leading-[1.12] transition-colors duration-200 ${
          isCompact ? 'text-[10px]' : 'text-[10.5px]'
        } ${
          visualActive
            ? useCyanRestActive
              ? 'font-bold text-[#45D5FF]'
              : 'font-bold text-[#1428C9] dark:text-[#93B4FF]'
            : 'font-medium text-[#50586A] dark:text-[#CBD5E1]'
        }`;

        if (item.isCenter) {
          const content = (
            <>
              <span
                className={`mb-liquid-center-btn relative flex shrink-0 items-center justify-center rounded-full text-white transition-transform duration-150 ease-out ${
                  isMirror ? '' : 'group-active:scale-[0.94]'
                } ${
                  active && !isMirror
                    ? 'ring-[2px] ring-white/95 dark:ring-[#93B4FF]/70'
                    : 'ring-[1.5px] ring-white/80 dark:ring-white/25'
                }`}
                style={{
                  width: `${centerBtnSize}px`,
                  height: `${centerBtnSize}px`,
                  marginTop: `${centerBtnTop}px`,
                }}
              >
                {renderItemIcon(
                  item,
                  active,
                  barWidth < 332
                    ? 'h-[28px] w-[32px] object-contain'
                    : 'h-[31px] w-[36px] object-contain',
                )}
              </span>
              <span
                className={`absolute inset-x-0 bottom-[8px] text-center whitespace-nowrap leading-[1.12] transition-colors duration-200 ${
                  isCompact ? 'text-[10px]' : 'text-[10.5px]'
                } ${
                  visualActive
                    ? 'font-bold text-[#1428C9] dark:text-[#93B4FF]'
                    : 'font-medium text-[#50586A] dark:text-[#CBD5E1]'
                }`}
              >
                {item.label}
              </span>
            </>
          );

          if (isMirror) {
            return (
              <li key={`m-${item.to}`} className="relative flex flex-col items-center">
                <div className="relative flex h-full w-full flex-col items-center">{content}</div>
              </li>
            );
          }

          return (
            <li key={item.to + item.label} className="relative flex min-w-0 justify-center">
              <Link
                to={item.to}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                draggable={false}
                onClick={(e) => {
                  if (pointerStateRef.current.suppressClick) {
                    e.preventDefault();
                    return;
                  }
                  // Hide the sliding glass smoothly when switching to the center Library button
                  springRef.current.targetOpacity = 0;
                  startSpringLoop();
                }}
                className="group relative flex h-full min-h-[44px] w-full min-w-[44px] flex-col items-center select-none focus-visible:rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#1736E8]"
              >
                {content}
              </Link>
            </li>
          );
        }

        const inner = (
          <span className="absolute inset-x-0 bottom-[8px] flex flex-col items-center">
            <span
              className={`flex h-[21px] w-[21px] items-center justify-center transition-colors duration-200 ${
                visualActive
                  ? useCyanRestActive
                    ? 'text-[#45D5FF]'
                    : 'text-[#1736E8] dark:text-[#93B4FF]'
                  : 'text-[#50586A] dark:text-[#CBD5E1]'
              }`}
            >
              {renderItemIcon(item, visualActive, 'h-[20px] w-[20px]')}
            </span>
            <span className={labelClass}>{item.label}</span>
          </span>
        );

        if (isMirror) {
          return (
            <li key={`m-${item.to}`} className="relative flex flex-col items-center">
              {inner}
            </li>
          );
        }

        return (
          <li key={item.to + item.label} className="relative flex min-w-0 justify-center">
            <Link
              to={item.to}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              draggable={false}
              onClick={(e) => {
                if (pointerStateRef.current.suppressClick) {
                  e.preventDefault();
                  return;
                }
                const cx = getTabCenterX(index);
                const s = springRef.current;
                if (s.opacity < 0.08) {
                  s.x = cx;
                  s.vx = 0;
                }
                s.targetX = cx;
                s.targetW = restLensW;
                s.targetH = restLensH;
                s.targetY = getLensTopForState(false);
                s.targetOpacity = 1;
                startSpringLoop();
              }}
              className="group relative flex h-full min-h-[44px] w-full min-w-[44px] items-end justify-center select-none transition-transform duration-150 ease-out active:scale-[0.95] focus-visible:rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#1736E8]"
            >
              {inner}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  /** Renders the unified milky-white glass pill + center wave surface. */
  const renderBarBackground = (isMirror: boolean) => {
    const idPrefix = `${filterId}-${isMirror ? 'm' : 'b'}`;
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ height: `${CONTAINER_H}px` }}
      >
        {/* Real-time frosted translucent glass clipped seamlessly to the unified pill+wave path */}
        <div
          className="mb-liquid-pill-glass absolute inset-0"
          style={{ clipPath: `path('${barPath.full}')` }}
        />

        {/* Sculptural rim, inner wave glow & soft translucent sheen */}
        <svg
          width={barWidth}
          height={CONTAINER_H}
          viewBox={`0 0 ${barWidth} ${CONTAINER_H}`}
          fill="none"
          className="absolute inset-0 block h-full w-full"
        >
          <defs>
            <radialGradient
              id={`${idPrefix}-wave-glow-l`}
              cx={barWidth / 2 - barPath.waveHalf * 0.65}
              cy={PILL_TOP + 2}
              r="38"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4169FF" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#6B93FF" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <radialGradient
              id={`${idPrefix}-wave-glow-r`}
              cx={barWidth / 2 + barPath.waveHalf * 0.65}
              cy={PILL_TOP + 2}
              r="38"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4169FF" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#6B93FF" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Solid opaque bar fill so scrolling content never shows through behind the navigation bar */}
          <path
            d={barPath.full}
            className="fill-white dark:fill-[#0F1E36]"
          />

          {/* Delicate royal-blue bounce glow hugging the concave liquid wave neck */}
          <path d={barPath.full} fill={`url(#${idPrefix}-wave-glow-l)`} />
          <path d={barPath.full} fill={`url(#${idPrefix}-wave-glow-r)`} />

          {/* Subtle inner concave edge dip shadow */}
          <path
            d={barPath.topRim}
            className="stroke-[#112440]/10 dark:stroke-black/35"
            strokeWidth="3.2"
            strokeLinecap="round"
            transform="translate(0, 1.5)"
          />

          {/* Crisp outer edge stroke along top and sides only (bottom edge sits flush on screen) */}
          <path
            d={barPath.topRim}
            className="stroke-white/85 dark:stroke-white/22"
            strokeWidth="1.25"
            strokeLinecap="round"
          />

          {/* Bright top specular gleam highlight riding smoothly over the wave crest */}
          <path
            d={barPath.topRim}
            className="stroke-white/95 dark:stroke-white/42"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>

        {/* Interactive pointer-following specular wash on press/drag (base bar only) */}
        {!isMirror && (
          <div
            ref={pointerGlowRef}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
            style={{ clipPath: `path('${barPath.full}')` }}
          />
        )}
      </div>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      className={`mb-liquid-nav pointer-events-none fixed inset-x-0 bottom-0 z-40 p-0 ${hideClass}`}
    >
      {/* Hidden SVG Optical Refraction + Subtle Chromatic Dispersion Filter */}
      {useSvgRefraction && dispMapUrl && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 overflow-hidden"
        >
          <defs>
            <filter
              id={filterId}
              x="-14%"
              y="-14%"
              width="128%"
              height="128%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={dispMapUrl}
                x="0"
                y="0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="dispMap"
              />
              {/* Red channel stronger outer edge refraction */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="30"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispR"
              />
              <feColorMatrix
                in="dispR"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chanR"
              />
              {/* Green channel center refraction */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="22"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispG"
              />
              <feColorMatrix
                in="dispG"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chanG"
              />
              {/* Blue channel tighter inner refraction */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="14"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispB"
              />
              <feColorMatrix
                in="dispB"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="chanB"
              />
              <feBlend in="chanR" in2="chanG" mode="screen" result="rg" />
              <feBlend in="rg" in2="chanB" mode="screen" result="rgb" />
              <feComposite in="rgb" in2="dispG" operator="in" />
            </filter>
          </defs>
        </svg>
      )}

      {/* Flush-bottom compact bar container with soft upward shadow & pointer gesture handling */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishGesture(e, false)}
        onPointerCancel={(e) => finishGesture(e, true)}
        className="pointer-events-auto relative w-full touch-pan-y select-none drop-shadow-[0_-6px_18px_rgba(35,51,125,0.12)] dark:drop-shadow-[0_-6px_20px_rgba(0,0,0,0.45)]"
        style={{ height: `${CONTAINER_H}px` }}
      >
        {/* Base Layer: Unified Milky-White Glass Bar + Wave */}
        {renderBarBackground(false)}

        {/* Calm Resting State Pill (matching attached reference image: flat #2B5182 capsule behind razor-sharp icons) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{ clipPath: `path('${barPath.full}')` }}
        >
          <div
            ref={restPillRef}
            className="mb-liquid-rest-pill pointer-events-none absolute left-0 top-0 rounded-full will-change-transform"
            style={{
              width: `${restLensW}px`,
              height: `${restLensH}px`,
            }}
          />
        </div>

        {/* Base Layer: Real Interactive 5 Navigation Items (100% sharp at rest) */}
        <div className="relative z-10 h-full">{renderItemsRow(false)}</div>

        {/* Active-Drag / Press-Hold Layer clipped strictly inside the navigation bar silhouette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{ clipPath: `path('${barPath.full}')` }}
        >
          <div
            ref={lensRef}
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
            style={{
              width: `${restLensW}px`,
              height: `${restLensH}px`,
              borderRadius: '999px',
              opacity: 0,
              visibility: 'hidden',
            }}
          >
          {/* Optical Clipped Viewport containing magnified & refracted mirror of the bar below */}
          <div className="relative h-full w-full overflow-hidden rounded-full">
            {/* Apply spherical displacement + chromatic aberration strictly to the moving lens bounds */}
            <div
              className="pointer-events-none relative h-full w-full overflow-hidden rounded-full"
              style={{
                filter: useSvgRefraction && dispMapUrl ? `url(#${filterId})` : undefined,
              }}
            >
              <div
                ref={mirrorRef}
                className="pointer-events-none absolute left-0 top-0 will-change-transform"
                style={{
                  width: `${barWidth}px`,
                  height: `${CONTAINER_H}px`,
                }}
              >
                <div ref={mirrorScaleRef} className="relative h-full w-full will-change-transform">
                  {renderBarBackground(true)}
                  {renderItemsRow(true)}
                </div>
              </div>
            </div>

            {/* Subtle frosted optical rim ring keeping center completely sharp & legible */}
            <div className="mb-liquid-lens-edge-blur pointer-events-none absolute inset-0 rounded-full" />

            {/* Directional royal-blue caustic bounce from the center Library button */}
            <div
              ref={blueBounceRef}
              className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-200"
            />
          </div>

          {/* Pure Borderless Convex Glass Dome Shell, Soft Specular Gleam & Gentle Caustics */}
          <div
            ref={lensShellRef}
            className="mb-liquid-lens-shell pointer-events-none absolute inset-0 rounded-full"
          />
          {(isDarkMode ? specDarkUrl : specLightUrl) && (
            <img
              ref={lensSpecImgRef}
              src={isDarkMode ? specDarkUrl : specLightUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-fill opacity-0 transition-opacity duration-150"
            />
          )}
          <div className="mb-liquid-lens-specular pointer-events-none absolute inset-x-[6%] top-[2px] h-[44%] rounded-full" />
          <div className="mb-liquid-lens-caustic pointer-events-none absolute inset-x-[12%] bottom-[2px] h-[28%] rounded-full" />
          </div>
        </div>
      </div>

      {/* Solid opaque safe-area filler locked flush to bottom screen edge (zero gap) */}
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-px w-full bg-white dark:bg-[#0F1E36]"
        style={{ height: 'calc(env(safe-area-inset-bottom, 0px) + 1px)' }}
      />
    </nav>
  );
}
