const HEX = /^#([0-9a-f]{6})$/i;
const FALLBACK_RGB = "rgb(140, 140, 140)";
// Dark tokens in src/tokens.css (--branch-l, --branch-c). Share images are always dark.
const DARK_L = 0.8;
const DARK_C = 0.12;

type Vec3 = [number, number, number];

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(x: number): number {
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

function linearToOklab([r, g, b]: Vec3): Vec3 {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklchToLinear(L: number, C: number, h: number): Vec3 {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(lin: Vec3): boolean {
  return lin.every((x) => x >= -1e-6 && x <= 1 + 1e-6);
}

function gamutMapped(L: number, C: number, h: number): Vec3 {
  const raw = oklchToLinear(L, C, h);
  if (inGamut(raw)) return raw;
  let lo = 0;
  let hi = C;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear(L, mid, h))) lo = mid;
    else hi = mid;
  }
  return oklchToLinear(L, lo, h).map((x) => Math.min(1, Math.max(0, x))) as Vec3;
}

/**
 * The branch ink the app draws in dark mode, as an rgb() string for canvas: the branch hue and
 * a chroma capped from the base colour, at the dark lightness plus the branch's lightness offset.
 * Non-hex input gives grey.
 */
export function branchInk(hex: string, lightness = 0): string {
  const m = HEX.exec(hex.trim());
  if (!m) return FALLBACK_RGB;
  const n = parseInt(m[1], 16);
  const lin: Vec3 = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => srgbToLinear(c / 255)) as Vec3;
  const [, a, b] = linearToOklab(lin);
  const C = Math.min(DARK_C, Math.max(0, Math.hypot(a, b) - 0.03) * 4);
  const h = Math.atan2(b, a);
  const out = gamutMapped(DARK_L + lightness, C, h).map((x) => Math.round(linearToSrgb(x) * 255));
  return `rgb(${out.join(", ")})`;
}
