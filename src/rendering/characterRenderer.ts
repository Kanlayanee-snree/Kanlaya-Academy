import type { CatActivity, PangActivity, WorldPoint } from '../domain/characterState';
import { getThemeCanvasColors } from '../theme/tokens';

export interface SpriteSet {
  pangIdle: HTMLImageElement;
  pangBlink: HTMLImageElement;
  catIdle: HTMLImageElement;
  catBlink: HTMLImageElement;
  catSleep: HTMLImageElement;
}

export interface DrawPangParams {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  spriteHeight: number;
  facingLeft: boolean;
  walkPhase: number;
  activity: PangActivity;
  isBlinking: boolean;
  time: number;
  reducedMotion: boolean;
}

export interface DrawCatParams {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  spriteHeight: number;
  facingLeft: boolean;
  walkPhase: number;
  activity: CatActivity;
  isBlinking: boolean;
  time: number;
  reducedMotion: boolean;
}

const SPRITE_PATHS = {
  pangIdle: '/src/assets/sprites/pang_idle.png',
  pangBlink: '/src/assets/sprites/pang_blink.png',
  catIdle: '/src/assets/sprites/cat_idle.png',
  catBlink: '/src/assets/sprites/cat_blink.png',
  catSleep: '/src/assets/sprites/cat_sleep.png',
} as const;

let cachedSprites: SpriteSet | null = null;

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

/**
 * Lazily load and cache the canonical sprite set for Pang and her black cat familiar.
 */
export function getCharacterSprites(): SpriteSet {
  if (!cachedSprites) {
    cachedSprites = {
      pangIdle: loadImage(SPRITE_PATHS.pangIdle),
      pangBlink: loadImage(SPRITE_PATHS.pangBlink),
      catIdle: loadImage(SPRITE_PATHS.catIdle),
      catBlink: loadImage(SPRITE_PATHS.catBlink),
      catSleep: loadImage(SPRITE_PATHS.catSleep),
    };
  }
  return cachedSprites;
}

/**
 * Draw Pang's approved chibi pixel-art sprite with ground shadow, warm wand/lantern
 * aura, walk bob/sway, blinking, and spellcasting sparkles.
 */
export function drawPangSprite(params: DrawPangParams): void {
  const {
    ctx,
    cx,
    cy,
    spriteHeight,
    facingLeft,
    walkPhase,
    activity,
    isBlinking,
    time,
    reducedMotion,
  } = params;

  const sprites = getCharacterSprites();
  const img = isBlinking && sprites.pangBlink.complete ? sprites.pangBlink : sprites.pangIdle;

  const isWalking = activity === 'walking';
  const isCasting = activity === 'spellcasting';
  const bob = reducedMotion
    ? 0
    : isWalking
      ? -Math.abs(Math.sin(walkPhase * 2)) * (spriteHeight * 0.065)
      : Math.sin(time * 2.4) * (spriteHeight * 0.015);
  const tilt = reducedMotion
    ? 0
    : isWalking
      ? Math.sin(walkPhase * 2) * 0.045
      : 0;

  const colors = getThemeCanvasColors();
  ctx.save();
  ctx.translate(cx, cy);

  // Soft elliptical ground shadow
  ctx.fillStyle = colors.groundShadowRgba;
  ctx.beginPath();
  ctx.ellipse(0, spriteHeight * 0.04, spriteHeight * 0.28, spriteHeight * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm golden magical aura (stronger during spellcasting)
  const wandOffsetX = facingLeft ? spriteHeight * 0.24 : -spriteHeight * 0.24;
  const wandOffsetY = -spriteHeight * 0.45 + bob;
  const flicker = reducedMotion ? 1 : 0.92 + Math.sin(time * 7.5) * 0.08;
  const auraRadius = spriteHeight * (isCasting ? 0.85 : 0.58);
  const auraAlpha = isCasting ? 0.52 : 0.3;
  const aura = ctx.createRadialGradient(
    wandOffsetX,
    wandOffsetY,
    spriteHeight * 0.04,
    wandOffsetX,
    wandOffsetY,
    auraRadius
  );
  aura.addColorStop(0, `rgba(${colors.goldBrightRgb}, ${auraAlpha * flicker})`);
  aura.addColorStop(0.5, `rgba(${colors.amethystGlowRgb}, ${auraAlpha * 0.34 * flicker})`);
  aura.addColorStop(1, `rgba(${colors.amethystRgb}, 0)`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(wandOffsetX, wandOffsetY, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Spellcasting wand sparkles
  if (isCasting && !reducedMotion) {
    for (let i = 0; i < 4; i++) {
      const angle = time * 5.2 + (i * Math.PI) / 2;
      const r = spriteHeight * 0.16;
      const sx = wandOffsetX + Math.cos(angle) * r;
      const sy = wandOffsetY + Math.sin(angle) * r;
      ctx.fillStyle = `rgba(${colors.starlightRgb}, 0.92)`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 2.5, 2.5);
    }
  }

  ctx.translate(0, bob);
  if (tilt !== 0) {
    ctx.rotate(tilt);
  }
  // Canonical artwork faces forward with wand on viewer's left; flip when moving right
  if (!facingLeft) {
    ctx.scale(-1, 1);
  }

  if (img.complete && img.naturalWidth > 0) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = spriteHeight * aspect;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -drawW / 2, -spriteHeight, drawW, spriteHeight);
  }

  ctx.restore();
}

/**
 * Draw Pang's black cat familiar with ground shadow, gentle walk hop, blinking,
 * sleeping pose, or affectionate leg-rubbing cuddle motion.
 */
export function drawCatFamiliarSprite(params: DrawCatParams): void {
  const {
    ctx,
    cx,
    cy,
    spriteHeight,
    facingLeft,
    walkPhase,
    activity,
    isBlinking,
    time,
    reducedMotion,
  } = params;

  const sprites = getCharacterSprites();
  let img = sprites.catIdle;
  if (activity === 'sleeping' && sprites.catSleep.complete) {
    img = sprites.catSleep;
  } else if (isBlinking && sprites.catBlink.complete) {
    img = sprites.catBlink;
  }

  const isWalking = activity === 'walking';
  const isPetted = activity === 'petted' || activity === 'rubbing';
  const hop = reducedMotion
    ? 0
    : isWalking
      ? -Math.abs(Math.sin(walkPhase * 2.4)) * (spriteHeight * 0.1)
      : isPetted
        ? -Math.abs(Math.sin(time * 9)) * (spriteHeight * 0.08)
        : Math.sin(time * 2.8 + 1.1) * (spriteHeight * 0.02);
  const swayX = reducedMotion || !isPetted ? 0 : Math.sin(time * 10) * (spriteHeight * 0.08);

  const colors = getThemeCanvasColors();
  ctx.save();
  ctx.translate(cx + swayX, cy);

  // Soft ground shadow
  ctx.fillStyle = colors.groundShadowRgba;
  ctx.beginPath();
  ctx.ellipse(0, spriteHeight * 0.05, spriteHeight * 0.42, spriteHeight * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, hop);
  if (!facingLeft) {
    ctx.scale(-1, 1);
  }

  if (img.complete && img.naturalWidth > 0) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = spriteHeight * aspect;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -drawW / 2, -spriteHeight, drawW, spriteHeight);
  }

  ctx.restore();
}

/**
 * Hit-test whether a percentage-based map click landed near the black cat familiar.
 */
export function isPointNearCat(
  pointPct: WorldPoint,
  catPosPct: WorldPoint,
  hitRadiusPct = 3.8
): boolean {
  return Math.hypot(pointPct.x - catPosPct.x, pointPct.y - catPosPct.y) <= hitRadiusPct;
}
