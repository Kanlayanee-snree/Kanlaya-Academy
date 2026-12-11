export type IntroStage =
  | 'envelope-enter'
  | 'seal-release'
  | 'flap-open'
  | 'letter-rise'
  | 'text-float'
  | 'complete';

export const INTRO_STAGES: readonly IntroStage[] = [
  'envelope-enter',
  'seal-release',
  'flap-open',
  'letter-rise',
  'text-float',
  'complete',
] as const;

export const TOTAL_INTRO_DURATION_MS = 8600;
export const REDUCED_MOTION_INTRO_DURATION_MS = 2400;

export interface LetterFloatConfig {
  char: string;
  index: number;
  isSpace: boolean;
  riseDelayMs: number;
  floatAmplitudeUpPx: number;
  floatAmplitudeDownPx: number;
  floatDriftXPx: number;
  floatDurationSec: number;
  floatPhaseSec: number;
  floatRotateDeg: number;
  direction: 'normal' | 'reverse';
}

/**
 * Determine the current automatic intro stage from elapsed milliseconds.
 * Transitions automatically through envelope entry, wax seal release, 3D flap
 * opening, emerging parchment paper, vanishing envelope with silky floating
 * letters, and completion.
 */
export function getIntroStageAtMs(elapsedMs: number, reducedMotion: boolean): IntroStage {
  const safeMs = Math.max(0, elapsedMs);

  if (reducedMotion) {
    if (safeMs >= REDUCED_MOTION_INTRO_DURATION_MS) return 'complete';
    return 'letter-rise';
  }

  if (safeMs < 850) return 'envelope-enter';
  if (safeMs < 1750) return 'seal-release';
  if (safeMs < 2750) return 'flap-open';
  if (safeMs < 3850) return 'letter-rise';
  if (safeMs < TOTAL_INTRO_DURATION_MS) return 'text-float';
  return 'complete';
}

/**
 * Deterministic pseudo-random helper in [0, 1) so each character keeps stable
 * floating parameters across React renders without jittering.
 */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generate gentle, slow, silky unequal floating parameters for each character.
 * Keeps text effortlessly readable while preserving independent enchanted motion.
 */
export function generateLetterFloatConfigs(text: string): LetterFloatConfig[] {
  const chars = Array.from(text);
  let prevSignature = '';

  return chars.map((char, index) => {
    const isSpace = char === ' ';
    if (isSpace) {
      return {
        char,
        index,
        isSpace: true,
        riseDelayMs: index * 18,
        floatAmplitudeUpPx: 0,
        floatAmplitudeDownPx: 0,
        floatDriftXPx: 0,
        floatDurationSec: 5,
        floatPhaseSec: 0,
        floatRotateDeg: 0,
        direction: 'normal',
      };
    }

    let attempt = 0;
    let up = -2.4;
    let down = 1.6;
    let duration = 5.2;
    let signature = '';

    do {
      const s = index * 17 + attempt * 31 + char.charCodeAt(0);
      up = -Number((1.2 + seededUnit(s + 1) * 3.1).toFixed(2)); // [-4.3, -1.2]
      down = Number((0.6 + seededUnit(s + 2) * 2.5).toFixed(2)); // [0.6, 3.1]
      duration = Number((4.2 + seededUnit(s + 3) * 2.5).toFixed(2)); // [4.2, 6.7]
      signature = `${up}|${down}|${duration}`;
      attempt += 1;
    } while (signature === prevSignature && attempt < 5);

    prevSignature = signature;

    const baseSeed = index * 29 + char.charCodeAt(0);
    const driftX = Number(((seededUnit(baseSeed + 4) - 0.5) * 1.1).toFixed(2)); // [-0.55, 0.55]
    const phase = -Number((seededUnit(baseSeed + 5) * 4.8).toFixed(2));
    const rotate = Number(((seededUnit(baseSeed + 6) - 0.5) * 2.8).toFixed(2)); // [-1.4, 1.4]
    const direction = seededUnit(baseSeed + 7) > 0.5 ? 'normal' : 'reverse';

    return {
      char,
      index,
      isSpace: false,
      riseDelayMs: index * 18,
      floatAmplitudeUpPx: up,
      floatAmplitudeDownPx: down,
      floatDriftXPx: driftX,
      floatDurationSec: duration,
      floatPhaseSec: phase,
      floatRotateDeg: rotate,
      direction,
    };
  });
}
