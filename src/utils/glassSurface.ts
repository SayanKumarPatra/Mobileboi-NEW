/**
 * Optical geometry & lighting math ported from React Bits <GlassSurface /> / <GlassLens />
 * (continuous-curvature squircle SDF, circular-arc bevel refraction, angular gleam rim,
 * and smooth sigmoid contact falloff). Zero external dependencies.
 */

export interface Vec3 {
  d: number;
  gx: number;
  gy: number;
}

const clamp = (v: number, min = 0, max = 1): number => (v < min ? min : v > max ? max : v);

/** Continuous-curvature corner swell function matching GlassSurface's SHAPE shader. */
function swell(s: number): number {
  const up = clamp((s + 0.615) / 0.708);
  const down = clamp((s - 0.093) / 0.635);
  const fall = 1 - down * down;
  return up * up * fall * fall * fall * fall;
}

/** Exact squircle signed distance field + unit outward normal from GlassSurface's SHAPE shader. */
export function roundBoxSDF(px: number, py: number, hx: number, hy: number, radius: number): Vec3 {
  const limit = Math.min(hx, hy);
  const r = Math.min(radius, limit);
  const sx = px < 0 ? -1 : 1;
  const sy = py < 0 ? -1 : 1;
  const qx = Math.abs(px) - hx + r;
  const qy = Math.abs(py) - hy + r;
  const denom = Math.max(r * 0.528, 0.001);
  const roomX = clamp((hx - r) / denom);
  const roomY = clamp((hy - r) / denom);
  const dent = r * 0.018;

  if (qx > 0 && qy > 0) {
    const l = Math.hypot(qx, qy) || 0.0001;
    const gx = qx / l;
    const gy = qy / l;
    const ax = gx * (1 + (gx * gx) / 6);
    const ay = gy * (1 + (gy * gy) / 6);
    return {
      d: l - r + dent * (swell(ax) * roomX + swell(ay) * roomY),
      gx: gx * sx,
      gy: gy * sy,
    };
  }

  const a = Math.max(qx, qy);
  const k = clamp(-a, 0.001, limit * 0.6);
  const t = Math.max(k - Math.abs(qx - qy), 0) / k;
  const w = 0.5 * t * t;
  const rawGx = qx > qy ? 1 - w : w;
  const rawGy = qx > qy ? w : 1 - w;
  const norm = Math.hypot(rawGx, rawGy) || 1;
  const bulge =
    qx > qy
      ? swell(qy / Math.max(r, 0.001)) * roomY
      : swell(qx / Math.max(r, 0.001)) * roomX;

  return {
    d: a + (t * t * t * k) / 6 - r + dent * bulge,
    gx: (rawGx / norm) * sx,
    gy: (rawGy / norm) * sy,
  };
}

/** Circular-arc optical bevel refraction curve from GlassSurface's SHAPE shader. */
export function bendAt(inside: number, bevel: number, amount: number): number {
  const safeBevel = Math.max(bevel, 0.001);
  const u = 1 - clamp(inside / safeBevel);
  return amount * (1 - Math.sqrt(Math.max(1 - u * u, 0)));
}

/** Smooth sigmoid falloff matching GlassSurface's `below()`. */
export function below(x: number): number {
  return 1 / (1 + Math.exp(-1.7 * x));
}

/** Angular specular rim gleam curve matching GlassSurface's `gleam()`. */
export function gleam(depth: number, along: number, scale = 2): number {
  const a = (Math.acos(Math.min(Math.abs(along), 1)) * 180) / Math.PI;
  const near = Math.max(1 - a / 80, 0);
  const far = Math.max(1 - a / 52, 0);
  const sharp = 1.57 * Math.exp(-1.35 * depth) * clamp((1 - depth) * scale + 0.5);
  const soft = 0.4 * Math.pow(Math.max(1 - depth / 8, 0), 2.6);
  return sharp * near * (0.82 + 0.18 * near * near * near) + soft * far;
}

/**
 * Generates an accurate displacement map PNG for SVG `<feDisplacementMap>`
 * using the exact GlassSurface squircle SDF + circular-arc `bendAt` refraction curve.
 */
export function createGlassLensDisplacementMap(
  width = 160,
  height = 104,
  bevelPx = 22,
  maxShift = 1,
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const hx = width / 2;
  const hy = height / 2;
  const radius = hy;
  const bevel = Math.min(bevelPx, hy * 0.92);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const sdf = roundBoxSDF(px, py, hx, hy, radius);
      const inside = Math.max(-sdf.d, 0);
      const shifted = inside > 0 ? bendAt(inside, bevel, maxShift) : 0;

      // Smooth fade at extreme outer boundary so edges never clip sharply
      const edgeFade = clamp((0.5 - sdf.d) * 1.2);
      const rx = sdf.gx * shifted * edgeFade;
      const ry = sdf.gy * shifted * edgeFade;

      const idx = (y * width + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(128 - rx * 124)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 - ry * 124)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Generates a crisp HiDPI specular gleam & inner rim highlight texture matching
 * React Bits' GlassLens lighting pass (`gleam` + `dip` shadow + rim bevel).
 */
export function createGlassLensSpecularMap(
  width = 180,
  height = 116,
  lightAngleDeg = -18,
  dark = false,
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const hx = width / 2;
  const hy = height / 2;
  const radius = hy;
  const rad = (lightAngleDeg * Math.PI) / 180;
  const lx = Math.sin(rad);
  const ly = -Math.cos(rad);
  const scale = 2.1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const sdf = roundBoxSDF(px, py, hx, hy, radius);
      const inside = Math.max(-sdf.d, 0);
      const cover = clamp(0.5 - sdf.d * scale);
      const idx = (y * width + x) * 4;

      if (cover <= 0) {
        data[idx + 3] = 0;
        continue;
      }

      // Specular gleam hugging both opposing curved edges (top & bottom crescents)
      const along = sdf.gx * lx + sdf.gy * ly;
      const rimGlow = inside < 14 ? gleam(inside * 0.65, along, scale) : 0;

      // Subtle inner concave dip shadow directly along the upper rim
      const dip = inside + 6 * sdf.gy;
      const dipShade =
        dip < 18 ? 0.085 * (below(dip / 3.2) - below((dip - 3.2) / 3.2)) : 0;

      // Fine bright outer bevel stroke
      const edgeLine = Math.exp(-Math.pow(inside * 0.85, 2)) * (0.35 + 0.65 * Math.abs(along));

      const intensity = Math.min(1, rimGlow * (dark ? 0.34 : 0.68) + edgeLine * (dark ? 0.24 : 0.56));
      const shadeStrength = dipShade * (dark ? 1.4 : 0.85);

      if (intensity >= shadeStrength) {
        // Subtle cool-white specular highlight
        data[idx] = dark ? 225 : 255;
        data[idx + 1] = dark ? 236 : 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(clamp(intensity) * cover * 255);
      } else {
        // Subtle optical thickness dip shadow
        data[idx] = dark ? 5 : 28;
        data[idx + 1] = dark ? 12 : 48;
        data[idx + 2] = dark ? 28 : 96;
        data[idx + 3] = Math.round(clamp(shadeStrength) * cover * 255);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}
