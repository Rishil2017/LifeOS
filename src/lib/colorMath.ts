// Tiny color utilities for generating a Tailwind-style 100→900 palette from
// one or two user-picked hex values. Output is in the `R G B` triplet format
// our CSS variables expect (e.g. `168 85 247`).

export type RGB = [number, number, number];

export function isValidHex(hex: string): boolean {
  if (!hex) return false;
  const s = hex.trim().replace('#', '');
  return /^[0-9a-fA-F]{3}$/.test(s) || /^[0-9a-fA-F]{6}$/.test(s);
}

export function hexToRgb(hex: string): RGB {
  let s = hex.trim().replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  return [
    parseInt(s.slice(0, 2), 16) || 0,
    parseInt(s.slice(2, 4), 16) || 0,
    parseInt(s.slice(4, 6), 16) || 0,
  ];
}

export function rgbToHex([r, g, b]: RGB): string {
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function rgbString([r, g, b]: RGB): string {
  return `${r} ${g} ${b}`;
}

export function lighten([r, g, b]: RGB, amount: number): RGB {
  const a = Math.max(0, Math.min(1, amount));
  return [
    Math.round(r + (255 - r) * a),
    Math.round(g + (255 - g) * a),
    Math.round(b + (255 - b) * a),
  ];
}

export function darken([r, g, b]: RGB, amount: number): RGB {
  const a = Math.max(0, Math.min(1, amount));
  return [
    Math.round(r * (1 - a)),
    Math.round(g * (1 - a)),
    Math.round(b * (1 - a)),
  ];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

/** Generates a full 100→900 palette from one base color. */
export function generateSolidPalette(hex: string): Record<number, RGB> {
  const base = hexToRgb(hex);
  return {
    100: lighten(base, 0.92),
    200: lighten(base, 0.82),
    300: lighten(base, 0.65),
    400: lighten(base, 0.40),
    500: base,
    600: darken(base, 0.12),
    700: darken(base, 0.28),
    800: darken(base, 0.45),
    900: darken(base, 0.60),
  };
}

/**
 * Generates a palette that gracefully blends two hues so the standard
 * `from-accent-500 to-accent-700` gradients render as a true two-tone sweep.
 * 500 = start, 700 = end, 600 = midpoint blend.
 */
export function generateGradientPalette(hex1: string, hex2: string): Record<number, RGB> {
  const start = hexToRgb(hex1);
  const end = hexToRgb(hex2);
  const mid = mix(start, end, 0.5);
  return {
    100: lighten(start, 0.88),
    200: lighten(start, 0.78),
    300: lighten(start, 0.60),
    400: lighten(start, 0.35),
    500: start,
    600: mid,
    700: end,
    800: darken(end, 0.22),
    900: darken(end, 0.42),
  };
}

/** Applies a palette to <html> as inline CSS variables. */
export function applyAccentPalette(palette: Record<number, RGB>) {
  const root = document.documentElement;
  for (const [shade, rgb] of Object.entries(palette)) {
    root.style.setProperty(`--accent-${shade}`, rgbString(rgb as RGB));
  }
}

/** Clears any inline accent overrides so [data-theme] rules win again. */
export function clearAccentOverrides() {
  const root = document.documentElement;
  for (const shade of [100, 200, 300, 400, 500, 600, 700, 800, 900]) {
    root.style.removeProperty(`--accent-${shade}`);
  }
}
