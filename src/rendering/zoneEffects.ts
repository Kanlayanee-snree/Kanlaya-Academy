import type { ZoneEffectType } from '../data/academyData';
import { getThemeCanvasColors } from '../theme/tokens';

export interface ZoneEffectParams {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  scaleRef: number;
  effectType: ZoneEffectType;
  time: number;
  reducedMotion: boolean;
  activationAge?: number;
  casterPos?: { x: number; y: number };
}

/**
 * Render a distinct, furniture-matched 60fps micro-animation for each zone type.
 * Only `arcane-ring` renders the rotating magical sigil; other zones use their own
 * tailored visual language (glint sweeps, fanned photos, potion mist & bubbles,
 * holographic scan frames, cozy embers, falling golden leaves, or constellations).
 */
export function drawZoneEffect(params: ZoneEffectParams): void {
  const {
    ctx,
    x,
    y,
    scaleRef,
    effectType,
    time,
    reducedMotion,
    activationAge,
    casterPos,
  } = params;
  const colors = getThemeCanvasColors();
  const r = Math.max(52, scaleRef * 0.11);

  const isCoolTheme =
    effectType === 'hologram-pulse' ||
    effectType === 'constellation' ||
    effectType === 'alchemy-bubbles';
  const primaryRgb = isCoolTheme ? colors.amethystGlowRgb : colors.roomAmberGlowRgb;
  const secondaryRgb = isCoolTheme ? colors.starlightRgb : colors.goldBrightRgb;

  // Brief subtle wand cast spark connecting Pang's wand to the clicked prop
  if (!reducedMotion && casterPos && activationAge !== undefined && activationAge < 0.65) {
    const p = Math.min(1, activationAge / 0.35);
    const fade = activationAge < 0.35 ? 1 : Math.max(0, 1 - (activationAge - 0.35) / 0.3);
    const midX = (casterPos.x + x) * 0.5;
    const midY = Math.min(casterPos.y, y) - r * 0.55;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(${primaryRgb}, ${0.55 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(casterPos.x, casterPos.y);
    ctx.quadraticCurveTo(midX, midY, x, y);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const tPos = Math.max(0, Math.min(1, p - i * 0.14));
      const inv = 1 - tPos;
      const bx = inv * inv * casterPos.x + 2 * inv * tPos * midX + tPos * tPos * x;
      const by = inv * inv * casterPos.y + 2 * inv * tPos * midY + tPos * tPos * y;
      ctx.fillStyle = `rgba(${secondaryRgb}, ${(1 - i * 0.25) * fade})`;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 - i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';

  // Soft ambient halo tailored to the zone's color temperature
  const baseGrad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.4);
  baseGrad.addColorStop(0, `rgba(${primaryRgb}, 0.28)`);
  baseGrad.addColorStop(0.55, `rgba(${primaryRgb}, 0.09)`);
  baseGrad.addColorStop(1, `rgba(${primaryRgb}, 0)`);
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
  ctx.fill();

  if (reducedMotion) {
    ctx.restore();
    return;
  }

  switch (effectType) {
    case 'photo-memories': {
      // Warm album glow + 5 polaroid memory cards fanning out gently in an arc
      for (let i = 0; i < 5; i++) {
        const fan = (i - 2) * 0.32;
        const floatY = -r * 0.45 - Math.abs(i - 2) * 4 + Math.sin(time * 1.5 + i * 1.1) * 6;
        const fx = Math.sin(fan) * r * 0.72;
        const tilt = fan * 0.55 + Math.sin(time * 1.1 + i) * 0.06;
        const alpha = 0.72 + 0.22 * Math.sin(time * 1.8 + i);

        ctx.save();
        ctx.translate(fx, floatY);
        ctx.rotate(tilt);
        ctx.fillStyle = `rgba(${colors.starlightRgb}, ${alpha * 0.18})`;
        ctx.strokeStyle = `rgba(${colors.roomAmberGlowRgb}, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.fillRect(-8, -10, 16, 20);
        ctx.strokeRect(-8, -10, 16, 20);
        // Inner photo frame rectangle
        ctx.fillStyle = `rgba(${colors.goldBrightRgb}, ${alpha * 0.32})`;
        ctx.fillRect(-5.5, -7.5, 11, 11);
        ctx.restore();
      }
      // Subtle warm shimmer motes
      for (let i = 0; i < 5; i++) {
        const cycle = (time * 0.35 + i * 0.2) % 1;
        const mx = Math.sin(time * 1.3 + i * 2) * r * 0.6;
        const my = r * 0.1 - cycle * r * 1.15;
        ctx.fillStyle = `rgba(${colors.goldBrightRgb}, ${Math.sin(cycle * Math.PI) * 0.85})`;
        ctx.fillRect(Math.round(mx), Math.round(my), 2.5, 2.5);
      }
      break;
    }

    case 'trophy-sparkle': {
      // Diagonal golden glint sweep across the trophy cabinet + crisp diamond lens flares
      const sweep = ((time * 0.55) % 1.8) - 0.4;
      if (sweep >= 0 && sweep <= 1) {
        const sx = -r * 0.8 + sweep * r * 1.6;
        const glintGrad = ctx.createLinearGradient(sx - 18, -r * 0.9, sx + 18, r * 0.5);
        glintGrad.addColorStop(0, `rgba(${colors.goldBrightRgb}, 0)`);
        glintGrad.addColorStop(0.5, `rgba(${colors.starlightRgb}, 0.35)`);
        glintGrad.addColorStop(1, `rgba(${colors.goldBrightRgb}, 0)`);
        ctx.fillStyle = glintGrad;
        ctx.beginPath();
        ctx.moveTo(sx - 18, -r * 0.85);
        ctx.lineTo(sx + 6, -r * 0.85);
        ctx.lineTo(sx + 24, r * 0.45);
        ctx.lineTo(sx, r * 0.45);
        ctx.closePath();
        ctx.fill();
      }

      const starPositions: Array<[number, number]> = [
        [-r * 0.45, -r * 0.65],
        [r * 0.35, -r * 0.72],
        [-r * 0.2, -r * 0.15],
        [r * 0.52, -r * 0.2],
        [0, -r * 0.9],
        [-r * 0.55, r * 0.15],
      ];
      starPositions.forEach(([px, py], i) => {
        const pulse = Math.max(0, Math.sin(time * 3.1 + i * 1.3));
        const starR = 11 * pulse;
        if (starR < 1) return;
        ctx.strokeStyle = `rgba(${colors.goldBrightRgb}, ${0.95 * pulse})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px - starR, py);
        ctx.lineTo(px + starR, py);
        ctx.moveTo(px, py - starR);
        ctx.lineTo(px, py + starR);
        ctx.stroke();
        ctx.fillStyle = `rgba(${colors.starlightRgb}, ${pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, 2 * pulse, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'book-glow': {
      // Soft reading-lamp cone from above + floating luminous page motes
      const lampGrad = ctx.createLinearGradient(0, -r * 1.35, 0, r * 0.3);
      lampGrad.addColorStop(0, `rgba(${colors.roomAmberGlowRgb}, 0.04)`);
      lampGrad.addColorStop(0.6, `rgba(${colors.roomAmberGlowRgb}, 0.22)`);
      lampGrad.addColorStop(1, `rgba(${colors.roomAmberGlowRgb}, 0)`);
      ctx.fillStyle = lampGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 1.35);
      ctx.lineTo(r * 0.22, -r * 1.35);
      ctx.lineTo(r * 0.85, r * 0.3);
      ctx.lineTo(-r * 0.85, r * 0.3);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const cycle = (time * 0.32 + i * 0.13) % 1;
        const gx = Math.sin(time * 1.2 + i * 1.4) * r * 0.48;
        const gy = r * 0.15 - cycle * r * 1.25;
        const alpha = Math.sin(cycle * Math.PI) * 0.88;
        ctx.fillStyle = i % 2 === 0 ? `rgba(${colors.roomAmberGlowRgb}, ${alpha})` : `rgba(${colors.starlightRgb}, ${alpha})`;
        ctx.fillRect(Math.round(gx - 2), Math.round(gy - 1.5), 4, 3);
      }
      break;
    }

    case 'alchemy-bubbles': {
      // Misty potion glow + 12 buoyant amethyst/starlight bubbles rising & popping
      for (let i = 0; i < 12; i++) {
        const cycle = (time * 0.48 + i * 0.09) % 1;
        const bx = Math.sin(i * 2.1 + time * 1.8) * r * 0.58;
        const by = r * 0.25 - cycle * r * 1.45;
        const alpha = (1 - cycle) * 0.92;
        const br = 3 + (i % 4) * 1.8;
        ctx.strokeStyle = `rgba(${colors.amethystGlowRgb}, ${alpha})`;
        ctx.fillStyle = `rgba(${colors.amethystRgb}, ${alpha * 0.26})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(${colors.starlightRgb}, ${alpha * 0.9})`;
        ctx.fillRect(Math.round(bx - br * 0.35), Math.round(by - br * 0.35), 2, 2);
      }
      break;
    }

    case 'hologram-pulse': {
      // Translucent holographic screen frame + vertical scanline + animated data bars
      const frameW = r * 1.25;
      const frameH = r * 0.85;
      const topY = -r * 1.08;
      const leftX = -frameW / 2;

      ctx.fillStyle = `rgba(${colors.amethystRgb}, 0.12)`;
      ctx.fillRect(leftX, topY, frameW, frameH);

      // Corner brackets
      const cLen = 10;
      ctx.strokeStyle = `rgba(${colors.amethystGlowRgb}, 0.9)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(leftX, topY + cLen);
      ctx.lineTo(leftX, topY);
      ctx.lineTo(leftX + cLen, topY);
      // Top-right
      ctx.moveTo(leftX + frameW - cLen, topY);
      ctx.lineTo(leftX + frameW, topY);
      ctx.lineTo(leftX + frameW, topY + cLen);
      // Bottom-left
      ctx.moveTo(leftX, topY + frameH - cLen);
      ctx.lineTo(leftX, topY + frameH);
      ctx.lineTo(leftX + cLen, topY + frameH);
      // Bottom-right
      ctx.moveTo(leftX + frameW - cLen, topY + frameH);
      ctx.lineTo(leftX + frameW, topY + frameH);
      ctx.lineTo(leftX + frameW, topY + frameH - cLen);
      ctx.stroke();

      // Vertical scanline sweep
      const scanY = topY + ((time * 0.65) % 1) * frameH;
      ctx.strokeStyle = `rgba(${colors.starlightRgb}, 0.65)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(leftX + 3, scanY);
      ctx.lineTo(leftX + frameW - 3, scanY);
      ctx.stroke();

      // Animated neural/data bars inside frame
      for (let i = 0; i < 5; i++) {
        const barH = (0.3 + 0.65 * Math.abs(Math.sin(time * 3.4 + i * 0.9))) * (frameH * 0.62);
        const bx = (i - 2) * (frameW * 0.17);
        const by = topY + frameH - 8;
        ctx.fillStyle = `rgba(${colors.amethystGlowRgb}, 0.7)`;
        ctx.fillRect(Math.round(bx - 4), Math.round(by - barH), 8, Math.round(barH));
        ctx.fillStyle = `rgba(${colors.starlightRgb}, 0.95)`;
        ctx.fillRect(Math.round(bx - 4), Math.round(by - barH), 8, 2);
      }
      break;
    }

    case 'arcane-ring': {
      // Signature double counter-rotating isometric rune circle + 6-point hexagram + orbiting orbs
      ctx.save();
      ctx.scale(1, 0.5);

      ctx.save();
      ctx.rotate(time * 0.75);
      ctx.strokeStyle = `rgba(${colors.roomAmberGlowRgb}, 0.85)`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-time * 0.65);
      ctx.strokeStyle = `rgba(${colors.goldBrightRgb}, 0.72)`;
      ctx.lineWidth = 1.5;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3 + tri * (Math.PI / 3);
          const vx = Math.cos(a) * r * 0.72;
          const vy = Math.sin(a) * r * 0.72;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();

      for (let i = 0; i < 4; i++) {
        const a = time * 1.9 + (i * Math.PI) / 2;
        const px = Math.cos(a) * r * 0.86;
        const py = Math.sin(a) * r * 0.42 - Math.abs(Math.sin(time * 2.2 + i)) * (r * 0.45);
        ctx.fillStyle = `rgba(${colors.starlightRgb}, 0.95)`;
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'tree-blossom': {
      // Swirling golden leaves/petals drifting on a breeze + warm firefly orbs
      for (let i = 0; i < 14; i++) {
        const cycle = (time * 0.26 + i * 0.08) % 1;
        const lx = Math.sin(time * 1.4 + i * 1.7) * r * 0.95 + (cycle - 0.5) * r * 0.4;
        const ly = -r * 0.95 + cycle * r * 1.45;
        const alpha = Math.sin(cycle * Math.PI) * 0.92;
        ctx.fillStyle = i % 3 === 0 ? `rgba(${colors.starlightRgb}, ${alpha})` : `rgba(${colors.goldBrightRgb}, ${alpha})`;
        ctx.fillRect(Math.round(lx), Math.round(ly), 4, 3);
      }
      for (let i = 0; i < 5; i++) {
        const fx = Math.cos(time * 0.9 + i * 1.4) * r * 0.7;
        const fy = -r * 0.35 + Math.sin(time * 1.6 + i * 2) * r * 0.45;
        const glow = 0.45 + 0.55 * Math.sin(time * 3 + i);
        ctx.fillStyle = `rgba(${colors.goldBrightRgb}, ${glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'hearth-cozy': {
      // Warm fireplace embers + gentle floating pixel hearts
      for (let i = 0; i < 12; i++) {
        const cycle = (time * 0.38 + i * 0.09) % 1;
        const lx = Math.sin(time * 1.7 + i * 1.5) * r * 0.62;
        const ly = r * 0.25 - cycle * r * 1.35;
        const alpha = (1 - cycle) * 0.9;
        ctx.fillStyle = i % 2 === 0 ? `rgba(${colors.roseRgb}, ${alpha})` : `rgba(${colors.roomAmberGlowRgb}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2 + (1 - cycle) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'constellation': {
      // Progressive star-to-star constellation lines + twinkling star flares
      const pts: Array<[number, number]> = [
        [-r * 0.88, -r * 0.5],
        [-r * 0.28, -r * 1.05],
        [r * 0.32, -r * 0.6],
        [r * 0.88, -r * 0.95],
        [r * 0.42, -r * 0.15],
        [-r * 0.42, -r * 0.18],
      ];
      ctx.strokeStyle = `rgba(${colors.amethystGlowRgb}, 0.82)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      pts.forEach(([px, py], idx) => {
        const tw = 0.5 + 0.5 * Math.sin(time * 3.4 + idx * 1.2);
        ctx.fillStyle = `rgba(${colors.starlightRgb}, ${0.65 + 0.35 * tw})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.6 + tw * 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();
}
