import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
} from 'react';
import type { BannerItem } from '../../types/index.ts';

export interface LiquidBannerDragHandle {
  go: (step: number) => void;
  goTo: (targetIndex: number) => void;
}

interface LiquidBannerDragProps {
  banners: BannerItem[];
  activeIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onDraggingChange?: (dragging: boolean) => void;
  duration?: number;
  dragSensitivity?: number;
  distortion?: number;
  dispersion?: number;
  shine?: number;
  maxDpr?: number;
  children: ReactNode;
}

const VERTEX_SHADER = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Adapted directly from React Bits LiquidDrag WebGL2 optical wave, chromatic dispersion & specular ridge shader
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;

uniform sampler2D slideA;
uniform sampler2D slideB;
uniform vec3 effects; // x: distortion, y: dispersion, z: shine
uniform float progress;
uniform float velocity;
uniform float pointerY;

float bell(float x) { return exp(-x * x); }

vec3 sampleSlide(sampler2D tex, vec2 p, float split) {
  vec2 cp = clamp(p, 0.001, 0.999);
  vec2 dx = dFdx(cp);
  vec2 dy = dFdy(cp);
  vec4 c = textureGrad(tex, cp, dx, dy);
  if (split < 0.00005) return c.rgb;
  float r = textureGrad(tex, clamp(cp - vec2(split, 0.0), 0.001, 0.999), dx, dy).r;
  float b = textureGrad(tex, clamp(cp + vec2(split, 0.0), 0.001, 0.999), dx, dy).b;
  return vec3(r, c.g, b);
}

void main() {
  float amount = smoothstep(0.0, 0.18, min(progress, 1.0 - progress));
  float speed = clamp(velocity, -3.0, 3.0);
  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);
  float curl = cos(uv.y * 6.28 - 0.45) * 0.017;
  float edge = 1.125 - 1.25 * progress + amount * (curl + 0.035 * speed - 0.185 * tanh(speed * 0.62) * bow);
  float d = uv.x - edge;
  float w = 1.0 + 0.08 * sin(uv.y * 5.4 - progress * 4.0) - 0.16 * bow;
  float x = d / w;
  float lens = bell(x * (14.0 + 2.0 * bow));
  float band = bell(x * 6.2);

  vec2 p = uv;
  p.x += (x * 1.18 * lens - 0.004 * sin(x * 48.0) * band + 0.012 * speed * band) * amount * effects.x;
  p.y += (y * 0.023 * lens + 0.013 * sin(uv.y * 7.5 + x * 21.0) * band) * amount * effects.x;

  // Subtle horizontal parallax slip so both banners glide physically into place
  vec2 pA = vec2(p.x + progress * 0.075, p.y);
  vec2 pB = vec2(p.x - (1.0 - progress) * 0.075, p.y);

  float split = (0.006 * lens + 0.0018 * band) * effects.y * amount;
  float mixEdge = smoothstep(-0.014, 0.014, d);

  vec3 color;
  if (mixEdge < 1.0) color = sampleSlide(slideA, pA, split);
  if (mixEdge > 0.0) {
    vec3 other = sampleSlide(slideB, pB, split);
    color = mixEdge >= 1.0 ? other : mix(color, other, mixEdge);
  }

  float ridge = x + 0.023 * cos(uv.y * 6.28) + 0.008 + 0.008 * sin(uv.y * 14.0);
  float glint = smoothstep(-1.25, 1.25, speed);
  float gleam = 0.19 * bell(ridge * 63.0) + 0.095 * bell(ridge * 34.0);
  gleam += mix(0.23, 0.035, glint) * bell((ridge + 0.083) * 90.0);
  gleam += mix(0.052, 0.223, glint) * bell((ridge - 0.134) * 92.0);
  gleam += 0.075 * bell((ridge - 0.207) * 52.0) + 0.061 * bell((ridge + 0.174) * 44.0);
  color += amount * effects.z * (gleam * (1.0 - color * 0.62) + 0.13 * band * (0.53 - color));

  fragColor = vec4(color, 1.0);
}`;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  return program;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || !words[0]) return [];
  const lines: string[] = [];
  let line = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(line);
  return lines.slice(0, maxLines);
}

function paintBannerToCanvas(
  canvas: HTMLCanvasElement,
  banner: BannerItem,
  img: HTMLImageElement | null
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w <= 0 || h <= 0) return;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  const isImageOnly = Boolean(img) && (banner.imageOnly === true || !banner.title.trim());

  if (isImageOnly && img) {
    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const frameRatio = w / Math.max(1, h);
    const ratioDiff = Math.max(frameRatio / imgRatio, imgRatio / frameRatio);
    const useCover = ratioDiff <= 1.38;

    ctx.fillStyle = '#0F223D';
    ctx.fillRect(0, 0, w, h);

    if (useCover) {
      // Exact full-bleed cover matching BannerImageFrame
      let drawW = w;
      let drawH = w / imgRatio;
      if (drawH < h) {
        drawH = h;
        drawW = h * imgRatio;
      }
      ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
    } else {
      // Ambient blurred backdrop + subtle scrim + crisp uncropped foreground
      ctx.save();
      ctx.filter = `blur(${Math.max(12, Math.round(w * 0.025))}px)`;
      let bgW = w * 1.12;
      let bgH = bgW / imgRatio;
      if (bgH < h * 1.12) {
        bgH = h * 1.12;
        bgW = bgH * imgRatio;
      }
      ctx.globalAlpha = 0.6;
      ctx.drawImage(img, (w - bgW) / 2, (h - bgH) / 2, bgW, bgH);
      ctx.restore();

      ctx.fillStyle = 'rgba(11, 25, 44, 0.18)';
      ctx.fillRect(0, 0, w, h);

      let drawH = h;
      let drawW = h * imgRatio;
      if (drawW > w) {
        drawW = w;
        drawH = w / imgRatio;
      }
      ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
    }
  } else {
    // Text + optional background image banner matching BannerCarousel layout
    const baseGrad = ctx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, '#0B192C');
    baseGrad.addColorStop(0.55, '#102447');
    baseGrad.addColorStop(1, '#1D3E72');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      let drawW = w;
      let drawH = w / imgRatio;
      if (drawH < h) {
        drawH = h;
        drawW = h * imgRatio;
      }
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
      ctx.restore();

      const scrim = ctx.createLinearGradient(0, 0, w, 0);
      scrim.addColorStop(0, 'rgba(11, 25, 44, 0.92)');
      scrim.addColorStop(0.55, 'rgba(16, 36, 71, 0.72)');
      scrim.addColorStop(1, 'rgba(16, 36, 71, 0.2)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
    }

    const scale = w / 800;
    const padX = Math.max(16, Math.round(w * 0.045));
    const maxTextW = Math.min(w - padX * 2, w * 0.62);
    const titleSize = clamp(Math.round(30 * scale), 16, 38);
    const subSize = clamp(Math.round(15 * scale), 11, 18);

    ctx.textBaseline = 'top';
    ctx.font = `700 ${titleSize}px "SolaimanLipi", "Noto Sans Bengali", "Inter", sans-serif`;
    const titleLines = wrapCanvasText(ctx, banner.title || '', maxTextW, 2);

    ctx.font = `400 ${subSize}px "SolaimanLipi", "Noto Sans Bengali", "Inter", sans-serif`;
    const subLines = banner.subtitle ? wrapCanvasText(ctx, banner.subtitle, maxTextW, 2) : [];

    const titleLH = titleSize * 1.32;
    const subLH = subSize * 1.45;
    const blockH =
      titleLines.length * titleLH +
      (subLines.length > 0 ? titleSize * 0.28 + subLines.length * subLH : 0);
    let y = (h - blockH) / 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${titleSize}px "SolaimanLipi", "Noto Sans Bengali", "Inter", sans-serif`;
    for (const line of titleLines) {
      ctx.fillText(line, padX, y);
      y += titleLH;
    }

    if (subLines.length > 0) {
      y += titleSize * 0.28;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = `400 ${subSize}px "SolaimanLipi", "Noto Sans Bengali", "Inter", sans-serif`;
      for (const line of subLines) {
        ctx.fillText(line, padX, y);
        y += subLH;
      }
    }
  }

  ctx.restore();
}

interface SlideEntry {
  texture: WebGLTexture | null;
  image: HTMLImageElement | null;
  ready: boolean;
  failed: boolean;
  aspectKey: string;
}

interface RendererInstance {
  draw: (
    position: number,
    speed: number,
    pointerY: number,
    width: number,
    height: number,
    effects: [number, number, number],
    at: (n: number) => number
  ) => boolean;
  preload: (indices: number[]) => void;
  resetAspect: () => void;
  dispose: () => void;
}

function createLiquidRenderer(
  canvas: HTMLCanvasElement,
  banners: BannerItem[],
  onReady: () => void
): RendererInstance | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'default',
  });
  if (!gl) return null;

  const program = makeProgram(gl);
  if (!program) return null;

  const uEffects = gl.getUniformLocation(program, 'effects');
  const uProgress = gl.getUniformLocation(program, 'progress');
  const uVelocity = gl.getUniformLocation(program, 'velocity');
  const uPointerY = gl.getUniformLocation(program, 'pointerY');
  gl.uniform1i(gl.getUniformLocation(program, 'slideA'), 0);
  gl.uniform1i(gl.getUniformLocation(program, 'slideB'), 1);

  const offscreen = document.createElement('canvas');
  const cache = new Map<number, SlideEntry>();
  let currentAspectKey = '';
  let lastW = 0;
  let lastH = 0;

  function getTargetSize(fallbackW: number, fallbackH: number): [number, number] {
    if (lastW > 16 && lastH > 16) return [lastW, lastH];
    const host = canvas.parentElement;
    if (host && host.clientWidth > 16 && host.clientHeight > 16) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      return [Math.round(host.clientWidth * dpr), Math.round(host.clientHeight * dpr)];
    }
    return [Math.max(2, fallbackW), Math.max(2, fallbackH)];
  }

  function uploadTexture(entry: SlideEntry, banner: BannerItem, width: number, height: number): boolean {
    if (!gl) return false;
    const [tw, th] = getTargetSize(width, height);
    offscreen.width = tw;
    offscreen.height = th;
    paintBannerToCanvas(offscreen, banner, entry.image);
    try {
      const tex = entry.texture ?? gl.createTexture();
      if (!tex) return false;
      entry.texture = tex;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, offscreen);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      entry.aspectKey = `${Math.round(tw / 16)}x${Math.round(th / 16)}`;
      entry.ready = true;
      return true;
    } catch {
      // Tainted canvas (remote host without CORS headers) -> gracefully skip WebGL for this slide
      entry.failed = true;
      entry.ready = false;
      return false;
    }
  }

  function ensureEntry(index: number, width: number, height: number): SlideEntry {
    const existing = cache.get(index);
    if (existing) {
      if (existing.ready && existing.aspectKey !== currentAspectKey && !existing.failed) {
        uploadTexture(existing, banners[index], width, height);
      }
      return existing;
    }

    const banner = banners[index];
    const entry: SlideEntry = {
      texture: null,
      image: null,
      ready: false,
      failed: false,
      aspectKey: currentAspectKey,
    };
    cache.set(index, entry);

    const src = (banner.imageUrl ?? '').trim();
    if (!src) {
      // Text-only banner can render immediately without waiting for image
      uploadTexture(entry, banner, width, height);
      return entry;
    }

    const img = new Image();
    const isSameOriginOrData =
      src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:');
    if (!isSameOriginOrData) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => {
      if (!cache.has(index)) return;
      entry.image = img;
      uploadTexture(entry, banner, width, height);
      onReady();
    };
    img.onerror = () => {
      if (!cache.has(index)) return;
      if (banner.imageOnly === true || !banner.title.trim()) {
        // Image-only banner without CORS cannot upload to WebGL safely
        entry.failed = true;
      } else {
        // Text+image banner can still render its navy gradient & title
        uploadTexture(entry, banner, width, height);
      }
      onReady();
    };
    img.src = src;
    return entry;
  }

  function removeEntry(index: number) {
    const entry = cache.get(index);
    if (!entry) return;
    if (entry.image) {
      entry.image.onload = null;
      entry.image.onerror = null;
    }
    if (entry.texture && gl) {
      gl.deleteTexture(entry.texture);
    }
    cache.delete(index);
  }

  return {
    preload(indices) {
      const [tw, th] = getTargetSize(800, 320);
      for (const idx of indices) {
        if (idx >= 0 && idx < banners.length) {
          ensureEntry(idx, tw, th);
        }
      }
    },
    resetAspect() {
      currentAspectKey = '';
    },
    draw(position, speed, pointerY, width, height, effects, at) {
      lastW = width;
      lastH = height;
      const nextAspectKey = `${Math.round(width / 16)}x${Math.round(height / 16)}`;
      if (currentAspectKey !== nextAspectKey) {
        currentAspectKey = nextAspectKey;
      }

      const base = Math.floor(position);
      const progress = position - base;
      const curIdx = at(base);
      const nxtIdx = at(base + 1);
      const prvIdx = at(base - 1);

      const a = ensureEntry(curIdx, width, height);
      const b = progress > 0.0001 ? ensureEntry(nxtIdx, width, height) : a;

      // Preload neighbors & evict distant textures to keep GPU memory minimal
      if (progress < 0.0001) {
        if (a.ready) {
          ensureEntry(nxtIdx, width, height);
          ensureEntry(prvIdx, width, height);
        }
        for (const key of Array.from(cache.keys())) {
          if (key !== curIdx && key !== nxtIdx && key !== prvIdx) {
            removeEntry(key);
          }
        }
      }

      if (!a.ready || !b.ready || a.failed || b.failed || !a.texture || !b.texture) {
        return false;
      }

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.texture);

      gl.uniform3f(uEffects, effects[0], effects[1], effects[2]);
      gl.uniform1f(uProgress, progress);
      gl.uniform1f(uVelocity, speed);
      gl.uniform1f(uPointerY, pointerY);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      for (const key of Array.from(cache.keys())) {
        removeEntry(key);
      }
      gl.deleteProgram(program);
    },
  };
}

export const LiquidBannerDrag = forwardRef<LiquidBannerDragHandle, LiquidBannerDragProps>(
  function LiquidBannerDrag(
    {
      banners,
      activeIndex,
      onIndexChange,
      onDraggingChange,
      duration = 1.12,
      dragSensitivity = 1.05,
      distortion = 0.95,
      dispersion = 1.0,
      shine = 0.95,
      maxDpr = 2,
      children,
    },
    ref
  ) {
    const hostRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const ctrlRef = useRef<{ go: (step: number) => void; goTo: (idx: number) => void } | null>(null);
    const latestRef = useRef({
      duration,
      dragSensitivity,
      distortion,
      dispersion,
      shine,
      maxDpr,
      onIndexChange,
      onDraggingChange,
    });

    useEffect(() => {
      latestRef.current = {
        duration,
        dragSensitivity,
        distortion,
        dispersion,
        shine,
        maxDpr,
        onIndexChange,
        onDraggingChange,
      };
    });

    const count = banners.length;
    const bannerSig = banners
      .map((b) => `${b.id}|${b.imageUrl}|${b.title}|${b.subtitle ?? ''}|${b.imageOnly ? 1 : 0}`)
      .join('~');

    useImperativeHandle(ref, () => ({
      go(step: number) {
        if (ctrlRef.current) ctrlRef.current.go(step);
        else if (count > 1) onIndexChange(((activeIndex + step) % count + count) % count);
      },
      goTo(targetIndex: number) {
        if (ctrlRef.current) ctrlRef.current.goTo(targetIndex);
        else if (count > 1) onIndexChange(((targetIndex % count) + count) % count);
      },
    }));

    useEffect(() => {
      if (count <= 1) return;
      const host = hostRef.current;
      const content = contentRef.current;
      const canvas = canvasRef.current;
      if (!host || !canvas) return;

      const motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      const at = (n: number) => ((n % count) + count) % count;

      let raf = 0;
      let lastTime = performance.now();
      let selected = clamp(activeIndex, 0, count - 1);
      let position = selected;
      let target = selected;
      let velocity = 0;
      let pointerY = 0.5;
      let canvasShown = false;

      let pendingDrag: {
        id: number;
        startX: number;
        startY: number;
        time: number;
      } | null = null;

      let activeDrag: {
        id: number;
        x: number;
        origin: number;
        time: number;
        speed: number;
        bounds: DOMRect;
      } | null = null;

      let tween: {
        from: number;
        to: number;
        start: number;
        length: number;
        momentum: number | null;
      } | null = null;

      const setCanvasVisible = (show: boolean) => {
        if (canvasShown === show) return;
        canvasShown = show;
        canvas.style.opacity = show ? '1' : '0';
      };

      const setFallbackOffset = (offsetFraction: number, animateBack = false) => {
        if (!content) return;
        if (Math.abs(offsetFraction) < 0.0005) {
          content.style.transition = animateBack ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : '';
          content.style.transform = '';
          if (animateBack) {
            window.setTimeout(() => {
              if (!activeDrag && content) content.style.transition = '';
            }, 280);
          }
          return;
        }
        content.style.transition = '';
        // Subtle tactile slide preview (~32% of drag distance, capped cleanly)
        const tx = clamp(-offsetFraction * 32, -32, 32);
        content.style.transform = `translate3d(${tx}%, 0, 0)`;
      };

      const schedule = () => {
        if (!raf) raf = window.requestAnimationFrame(tick);
      };

      let renderer = createLiquidRenderer(canvas, banners, schedule);
      renderer?.preload([at(selected), at(selected + 1), at(selected - 1)]);

      function tick(now: number) {
        raf = 0;
        const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
        lastTime = now;

        const opts = latestRef.current;
        const reduced = Boolean(motionMq?.matches);
        const before = position;

        if (activeDrag && !reduced) {
          const offset = position - target;
          const decay = Math.exp(-20 * dt);
          const travel = (velocity + 20 * offset) * dt;
          position = target + (offset + travel) * decay;
          velocity = (velocity - 20 * travel) * decay;
          if (Math.abs(target - position) < 0.0001 && Math.abs(velocity) < 0.001) {
            position = target;
            velocity = 0;
          }
        } else if (tween) {
          const t =
            !renderer || reduced || tween.length <= 0
              ? 1
              : clamp((now - tween.start) / tween.length, 0, 1);
          let ease = t * t * (3 - 2 * t);
          if (tween.momentum !== null) {
            const slope = 1 - tween.momentum;
            ease =
              (1 - (1 + 7 * t * slope) * Math.exp(-7 * t)) /
              (1 - (1 + 7 * slope) * Math.exp(-7));
          }
          position = tween.from + (tween.to - tween.from) * ease;
          velocity += ((position - before) / dt - velocity) * (1 - Math.exp(-dt / 0.035));
          if (t >= 1) {
            selected = position = target = at(tween.to);
            tween = null;
            velocity = 0;
          }
        }

        const isMoving = Boolean(tween) || Boolean(activeDrag);
        const width = host!.clientWidth;
        const height = host!.clientHeight;

        let drew = false;
        if (isMoving && width > 0 && height > 0 && renderer && !reduced) {
          const dpr = Math.min(
            window.devicePixelRatio || 1,
            Math.max(0.75, opts.maxDpr),
            Math.sqrt(2400000 / (width * height))
          );
          const cw = Math.round(width * dpr);
          const ch = Math.round(height * dpr);
          if (canvas!.width !== cw || canvas!.height !== ch) {
            canvas!.width = cw;
            canvas!.height = ch;
            renderer.resetAspect();
          }

          drew = renderer.draw(
            position,
            velocity,
            pointerY,
            cw,
            ch,
            [opts.distortion, opts.dispersion, opts.shine],
            at
          );
          setCanvasVisible(drew);
        } else {
          // When resting at exact slide, show the razor-sharp native DOM banner underneath
          setCanvasVisible(false);
        }

        // Tactile fallback movement if WebGL isn't drawing (e.g., non-CORS image host or reduced motion)
        if (activeDrag && !drew) {
          setFallbackOffset(position - activeDrag.origin);
        } else if (!activeDrag) {
          setFallbackOffset(0, false);
        }

        if (
          tween ||
          (activeDrag && !reduced && (position !== target || Math.abs(velocity) > 0.001))
        ) {
          schedule();
        }
      }

      function animate(to: number, release: boolean) {
        const opts = latestRef.current;
        const lead = target - position;
        target = to;
        const next = at(target);
        const distance = Math.min(1, Math.abs(target - position));
        const length = Math.max(0, opts.duration) * (release ? 780 : 950 * Math.sqrt(distance));

        if (!renderer || motionMq?.matches || length <= 0) {
          selected = position = target = next;
          tween = null;
          velocity = 0;
          setCanvasVisible(false);
          setFallbackOffset(0, true);
          opts.onIndexChange(next);
          return;
        }

        tween = {
          from: position,
          to: target,
          start: performance.now(),
          length: position === target ? 0 : length,
          momentum: release && distance > 0 ? clamp((1.38 * lead) / (target - position), 0, 1) : null,
        };
        if (next !== selected) {
          selected = next;
          opts.onIndexChange(next);
        }
        setFallbackOffset(0, !canvasShown);
        schedule();
      }

      function go(step: number) {
        if (count < 2 || activeDrag) return;
        pointerY = 0.5;
        const next = (tween?.to ?? selected) + step;
        if (Math.abs(next - position) > 2) return;
        animate(next, false);
      }

      function goTo(targetIdx: number) {
        if (count < 2 || activeDrag) return;
        const clean = at(targetIdx);
        const cur = at(selected);
        if (clean === cur) return;
        pointerY = 0.5;
        // Choose shortest circular step
        let diff = clean - cur;
        if (diff > count / 2) diff -= count;
        if (diff < -count / 2) diff += count;
        animate(selected + diff, false);
      }

      // Suppress accidental link click right after a horizontal liquid drag
      const suppressClick = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
      };

      const preventNativeDrag = (e: DragEvent) => {
        e.preventDefault();
      };

      function detachWindowListeners() {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      }

      function onPointerDown(e: PointerEvent) {
        if (!e.isPrimary || count < 2) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if ((e.target as HTMLElement | null)?.closest('button')) return;
        pendingDrag = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          time: e.timeStamp,
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
      }

      function onPointerMove(e: PointerEvent) {
        if (pendingDrag && pendingDrag.id === e.pointerId && !activeDrag) {
          const dx = e.clientX - pendingDrag.startX;
          const dy = e.clientY - pendingDrag.startY;
          if (Math.hypot(dx, dy) < 6) return;
          if (Math.abs(dy) > Math.abs(dx) * 1.15) {
            // User is scrolling the page vertically — yield gracefully
            pendingDrag = null;
            detachWindowListeners();
            return;
          }
          const bounds = host!.getBoundingClientRect();
          try {
            host!.setPointerCapture(e.pointerId);
          } catch {
            // window listeners still track dragging cleanly
          }
          host!.style.cursor = 'grabbing';
          activeDrag = {
            id: e.pointerId,
            x: pendingDrag.startX,
            origin: position,
            time: e.timeStamp,
            speed: 0,
            bounds,
          };
          pendingDrag = null;
          tween = null;
          velocity = 0;
          target = position;
          pointerY = clamp((e.clientY - bounds.top) / Math.max(1, bounds.height), 0, 1);
          latestRef.current.onDraggingChange?.(true);
        }

        if (!activeDrag || activeDrag.id !== e.pointerId) return;
        const { bounds, origin, x } = activeDrag;
        const delta = ((x - e.clientX) * latestRef.current.dragSensitivity) / Math.max(1, bounds.width);
        const value = clamp(origin + delta, Math.ceil(origin) - 1, Math.floor(origin) + 1);
        const speed = ((value - target) * 1000) / Math.max(8, e.timeStamp - activeDrag.time);
        activeDrag.speed = 0.4 * activeDrag.speed + 0.6 * speed;
        activeDrag.time = e.timeStamp;
        pointerY = clamp((e.clientY - bounds.top) / Math.max(1, bounds.height), 0, 1);
        target = value;
        if (motionMq?.matches) {
          position = value;
        }
        schedule();
      }

      function onPointerUp(e: PointerEvent) {
        if (pendingDrag && pendingDrag.id === e.pointerId) {
          pendingDrag = null;
          detachWindowListeners();
          return;
        }
        if (!activeDrag || activeDrag.id !== e.pointerId) return;
        detachWindowListeners();
        try {
          if (host!.hasPointerCapture?.(e.pointerId)) {
            host!.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        const { origin, speed, time } = activeDrag;
        const delta = target - origin;
        const flick =
          e.timeStamp - time < 160 && Math.abs(speed) > 0.35 && Math.abs(delta) > 0.02;
        const advance = e.type === 'pointerup' && (Math.abs(delta) > 0.12 || flick);
        const to = advance
          ? delta > 0
            ? Math.floor(origin) + 1
            : Math.ceil(origin) - 1
          : Math.round(origin);

        activeDrag = null;
        host!.style.cursor = 'grab';
        latestRef.current.onDraggingChange?.(false);

        // Block the synthetic click that follows a real drag gesture
        if (Math.abs(delta) > 0.02) {
          host!.addEventListener('click', suppressClick, { capture: true, once: true });
          window.setTimeout(() => {
            host!.removeEventListener('click', suppressClick, { capture: true });
          }, 160);
        }

        animate(to, true);
      }

      function onContextLost(e: Event) {
        e.preventDefault();
        renderer?.dispose();
        renderer = null;
        setCanvasVisible(false);
      }

      function onContextRestored() {
        renderer = createLiquidRenderer(canvas!, banners, schedule);
        schedule();
      }

      function onResize() {
        renderer?.resetAspect();
        schedule();
      }

      ctrlRef.current = { go, goTo };
      const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
      observer?.observe(host);

      host.addEventListener('pointerdown', onPointerDown);
      host.addEventListener('dragstart', preventNativeDrag);
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      return () => {
        ctrlRef.current = null;
        host.style.cursor = '';
        setFallbackOffset(0, false);
        observer?.disconnect();
        detachWindowListeners();
        host.removeEventListener('pointerdown', onPointerDown);
        host.removeEventListener('dragstart', preventNativeDrag);
        host.removeEventListener('click', suppressClick, { capture: true });
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (raf) window.cancelAnimationFrame(raf);
        renderer?.dispose();
      };
      // Re-init cleanly only when the actual banner list changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bannerSig, count]);

    return (
      <div
        ref={hostRef}
        className="relative w-full overflow-hidden rounded-[10px] select-none sm:rounded-[12px]"
        style={{
          touchAction: count > 1 ? 'pan-y' : 'auto',
          cursor: count > 1 ? 'grab' : undefined,
        }}
      >
        <div ref={contentRef} className="will-change-transform">
          {children}
        </div>

        {count > 1 && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full rounded-[10px] sm:rounded-[12px]"
            style={{ opacity: 0 }}
          />
        )}
      </div>
    );
  }
);
