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
 * using the exact GlassSurface squircle SDF + steep circular-arc `bendAt` outer bevel.
 * Center stays crystal-clear & razor-sharp; outer ~28% bends sharply like a real glass dome.
 */
export function createGlassLensDisplacementMap(
  width = 192,
  height = 128,
  bevelPx = 30,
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
  const bevel = Math.min(bevelPx, hy * 0.9);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const sdf = roundBoxSDF(px, py, hx, hy, radius);
      const inside = Math.max(-sdf.d, 0);

      // Steep optical meniscus curve matching thick convex glass lens edges
      const baseBend = inside > 0 ? bendAt(inside, bevel, maxShift) : 0;
      const steepBend = Math.pow(baseBend, 1.35);

      // Smooth fade at extreme outer 1px boundary so edge never tears
      const edgeFade = clamp((0.6 - sdf.d) * 1.4);
      const rx = sdf.gx * steepBend * edgeFade;
      const ry = sdf.gy * steepBend * edgeFade;

      const idx = (y * width + x) * 4;
      // Push outward gently near the edge so bar lines curve smoothly inward into the glass lip
      data[idx] = Math.max(0, Math.min(255, Math.round(128 - rx * 126)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 - ry * 126)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Generates a realistic HiDPI optical glass meniscus & subtle chromatic dispersion texture
 * inspired by iOS 26 Liquid Glass: crystal-clear center, razor-thin dark refractive silhouette,
 * delicate top/bottom curved highlights, and authentic cyan/amber prism glints at the steep lips.
 * Zero painted sticker border.
 */
export function createGlassLensSpecularMap(
  width = 240,
  height = 160,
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
  const scale = 2.2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const sdf = roundBoxSDF(px, py, hx, hy, radius);
      const inside = Math.max(-sdf.d, 0);
      const cover = clamp(0.55 - sdf.d * scale);
      const idx = (y * width + x) * 4;

      if (cover <= 0) {
        data[idx + 3] = 0;
        continue;
      }

      // Normalized vertical curvature factor: strongest at top & bottom curved dome lips
      const topBottom = Math.pow(Math.abs(sdf.gy), 2.4);
      const along = sdf.gx * lx + sdf.gy * ly;
      const lipMask = Math.exp(-Math.pow((inside - 3.6) / 3.8, 2));

      // 1. Razor-thin dark refractive glass contour (total internal reflection edge)
      const tirDark =
        Math.exp(-Math.pow(inside / 1.55, 2)) * (dark ? 0.62 : 0.36) * (0.65 + 0.35 * Math.abs(sdf.gy));

      // 2. Subtle inner caustic shadow band just inside the dark rim
      const dip = inside + 3.5 * sdf.gy;
      const innerDepth =
        dip < 16 ? (dark ? 0.14 : 0.08) * (below(dip / 2.8) - below((dip - 2.8) / 2.8)) : 0;

      // 3. Delicate specular sheen hugging the curved dome interior (never a fat white ring)
      const specGlow = inside < 15 ? gleam(inside * 0.72, along, scale) : 0;
      const softLight = specGlow * (dark ? 0.28 : 0.44) * (0.45 + 0.55 * topBottom);

      // 4. Authentic subtle RGB chromatic dispersion flare right on the top & bottom curved lips
      //    (cyan/blue leaning left, warm amber/orange leaning right like real flint glass)
      const xNorm = px / hx;
      const flareMask = lipMask * topBottom * Math.exp(-Math.pow((Math.abs(xNorm) - 0.18) / 0.28, 2));
      const prismCyan = flareMask * clamp(0.65 - xNorm * 1.15) * (dark ? 0.58 : 0.42);
      const prismWarm = flareMask * clamp(0.65 + xNorm * 1.15) * (dark ? 0.52 : 0.36);

      // Combine channels cleanly (premultiplied-feel alpha blend into RGBA)
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      const add = (cr: number, cg: number, cb: number, ca: number) => {
        if (ca <= 0.001) return;
        const nextA = ca + a * (1 - ca);
        if (nextA > 0) {
          r = (cr * ca + r * a * (1 - ca)) / nextA;
          g = (cg * ca + g * a * (1 - ca)) / nextA;
          b = (cb * ca + b * a * (1 - ca)) / nextA;
          a = nextA;
        }
      };

      add(dark ? 2 : 12, dark ? 6 : 20, dark ? 14 : 36, tirDark + innerDepth);
      add(235, 246, 255, softLight);
      add(68, 212, 255, prismCyan);
      add(255, 168, 76, prismWarm);

      data[idx] = Math.round(clamp(r, 0, 255));
      data[idx + 1] = Math.round(clamp(g, 0, 255));
      data[idx + 2] = Math.round(clamp(b, 0, 255));
      data[idx + 3] = Math.round(clamp(a) * cover * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}
