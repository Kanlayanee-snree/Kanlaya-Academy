import { describe, expect, it } from 'vitest';
import {
  awardRelicInspection,
  awardSpellCompletion,
  createInitialVisitorProgress,
} from './visitorProgression';

describe('visitorProgression (RED -> GREEN -> REFACTOR)', () => {
  it('awards Stardust once per room spell and prevents duplicate rewards', () => {
    let state = createInitialVisitorProgress();
    expect(state.stardust).toBe(0);

    const first = awardSpellCompletion(state, 'academic-career-hall', false);
    expect(first.awardedStardust).toBe(25);
    expect(first.state.stardust).toBe(25);
    expect(first.state.solvedRoomIds).toContain('academic-career-hall');
    expect(first.state.badges).toContain('First Spell');

    // Re-solving the same room grants 0 duplicate Stardust
    const duplicate = awardSpellCompletion(first.state, 'academic-career-hall', false);
    expect(duplicate.awardedStardust).toBe(0);
    expect(duplicate.state.stardust).toBe(25);
  });

  it('awards zero Stardust when skipping a spell', () => {
    const state = createInitialVisitorProgress();
    const skipped = awardSpellCompletion(state, 'invention-laboratory', true);
    expect(skipped.awardedStardust).toBe(0);
    expect(skipped.state.stardust).toBe(0);
    expect(skipped.state.solvedRoomIds).not.toContain('invention-laboratory');
  });

  it('awards Stardust once per inspected relic', () => {
    const state = createInitialVisitorProgress();
    const first = awardRelicInspection(state, 'lab-alembics');
    expect(first.awardedStardust).toBe(10);
    expect(first.state.stardust).toBe(10);

    const repeat = awardRelicInspection(first.state, 'lab-alembics');
    expect(repeat.awardedStardust).toBe(0);
    expect(repeat.state.stardust).toBe(10);
  });
});
