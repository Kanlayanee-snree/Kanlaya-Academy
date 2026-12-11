import { describe, expect, it } from 'vitest';
import {
  INTRO_STAGES,
  TOTAL_INTRO_DURATION_MS,
  generateLetterFloatConfigs,
  getIntroStageAtMs,
} from './introSequence';

describe('introSequence (RED -> GREEN -> REFACTOR)', () => {
  it('progresses automatically through envelope opening, vanishing, and floating text', () => {
    expect(INTRO_STAGES).toEqual([
      'envelope-enter',
      'seal-release',
      'flap-open',
      'letter-rise',
      'text-float',
      'complete',
    ]);

    expect(TOTAL_INTRO_DURATION_MS).toBe(8600);
    expect(getIntroStageAtMs(0, false)).toBe('envelope-enter');
    expect(getIntroStageAtMs(950, false)).toBe('seal-release');
    expect(getIntroStageAtMs(1850, false)).toBe('flap-open');
    expect(getIntroStageAtMs(2850, false)).toBe('letter-rise');
    expect(getIntroStageAtMs(4200, false)).toBe('text-float');
    expect(getIntroStageAtMs(TOTAL_INTRO_DURATION_MS, false)).toBe('complete');
  });

  it('completes quickly and calmly in reducedMotion mode', () => {
    expect(getIntroStageAtMs(200, true)).toBe('letter-rise');
    expect(getIntroStageAtMs(2600, true)).toBe('complete');
  });

  it('generates gentle, slow, silky unequal floating parameters for every visible character', () => {
    const configs = generateLetterFloatConfigs('Welcome to Alderwood');
    const visible = configs.filter((c) => !c.isSpace);

    expect(configs).toHaveLength('Welcome to Alderwood'.length);
    expect(configs.some((c) => c.isSpace)).toBe(true);

    for (const item of visible) {
      expect(item.floatAmplitudeUpPx).toBeGreaterThanOrEqual(-4.5);
      expect(item.floatAmplitudeUpPx).toBeLessThanOrEqual(-1.2);
      expect(item.floatAmplitudeDownPx).toBeGreaterThanOrEqual(0.6);
      expect(item.floatAmplitudeDownPx).toBeLessThanOrEqual(3.2);
      expect(item.floatDriftXPx).toBeGreaterThanOrEqual(-0.6);
      expect(item.floatDriftXPx).toBeLessThanOrEqual(0.6);
      expect(item.floatDurationSec).toBeGreaterThanOrEqual(4.2);
      expect(item.floatDurationSec).toBeLessThanOrEqual(6.8);
      expect(item.floatPhaseSec).toBeLessThanOrEqual(0);
      expect(item.floatRotateDeg).toBeGreaterThanOrEqual(-1.5);
      expect(item.floatRotateDeg).toBeLessThanOrEqual(1.5);
      expect(['normal', 'reverse']).toContain(item.direction);
    }

    // Adjacent visible characters must never share identical vertical float & duration
    for (let i = 1; i < visible.length; i++) {
      const prev = visible[i - 1];
      const curr = visible[i];
      const sameMotion =
        prev.floatAmplitudeUpPx === curr.floatAmplitudeUpPx &&
        prev.floatAmplitudeDownPx === curr.floatAmplitudeDownPx &&
        prev.floatDurationSec === curr.floatDurationSec;
      expect(sameMotion).toBe(false);
    }
  });
});
