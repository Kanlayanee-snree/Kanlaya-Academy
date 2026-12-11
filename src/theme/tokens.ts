/**
 * Centralized Canvas 2D theme color reader.
 * Reads CSS custom properties defined in `src/index.css` with safe fallbacks
 * for SSR/jsdom test environments so no visual colors are hardcoded in renderers.
 */

export interface ThemeCanvasColors {
  castleVoidRgb: string;
  amethystRgb: string;
  amethystGlowRgb: string;
  starlightRgb: string;
  goldRgb: string;
  goldBrightRgb: string;
  roomAmberRgb: string;
  roomAmberGlowRgb: string;
  roseRgb: string;
  groundShadowRgba: string;
}

const FALLBACK_HEX: Record<string, string> = {
  '--color-castle-void': '#0e0a18',
  '--color-amethyst': '#9d6df2',
  '--color-amethyst-glow': '#c8a2ff',
  '--color-starlight': '#f7f1fc',
  '--color-gold': '#ebb354',
  '--color-gold-bright': '#f8cc79',
  '--color-room-amber': '#eeb252',
  '--color-room-amber-glow': '#ffe4a1',
  '--color-rose': '#f48a9e',
};

function hexToRgbTriplet(hex: string, fallback: string): string {
  const clean = (hex || fallback).trim().replace('#', '');
  if (clean.length !== 6) {
    return hexToRgbTriplet(fallback, '#0e0a18');
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) {
    return hexToRgbTriplet(fallback, '#0e0a18');
  }
  return `${r}, ${g}, ${b}`;
}

function readCssVar(name: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return FALLBACK_HEX[name] ?? '#0e0a18';
  }
  const raw = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw || FALLBACK_HEX[name] || '#0e0a18';
}

let cachedColors: ThemeCanvasColors | null = null;

/**
 * Return cached RGB triplets derived from CSS theme custom properties.
 */
export function getThemeCanvasColors(): ThemeCanvasColors {
  if (cachedColors) {
    return cachedColors;
  }

  const castleVoidRgb = hexToRgbTriplet(readCssVar('--color-castle-void'), FALLBACK_HEX['--color-castle-void']);
  cachedColors = {
    castleVoidRgb,
    amethystRgb: hexToRgbTriplet(readCssVar('--color-amethyst'), FALLBACK_HEX['--color-amethyst']),
    amethystGlowRgb: hexToRgbTriplet(readCssVar('--color-amethyst-glow'), FALLBACK_HEX['--color-amethyst-glow']),
    starlightRgb: hexToRgbTriplet(readCssVar('--color-starlight'), FALLBACK_HEX['--color-starlight']),
    goldRgb: hexToRgbTriplet(readCssVar('--color-gold'), FALLBACK_HEX['--color-gold']),
    goldBrightRgb: hexToRgbTriplet(readCssVar('--color-gold-bright'), FALLBACK_HEX['--color-gold-bright']),
    roomAmberRgb: hexToRgbTriplet(readCssVar('--color-room-amber'), FALLBACK_HEX['--color-room-amber']),
    roomAmberGlowRgb: hexToRgbTriplet(readCssVar('--color-room-amber-glow'), FALLBACK_HEX['--color-room-amber-glow']),
    roseRgb: hexToRgbTriplet(readCssVar('--color-rose'), FALLBACK_HEX['--color-rose']),
    groundShadowRgba: `rgba(${castleVoidRgb}, 0.54)`,
  };
  return cachedColors;
}
