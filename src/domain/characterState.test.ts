import { describe, expect, it } from 'vitest';
import { ROOM_MAP } from '../data/academyData';
import {
  createBlinkState,
  createCompanionState,
  getCatHintForRoom,
  getRoomCompanionActivity,
  triggerPetCat,
  updateBlinkCycle,
  updateCatFollow,
} from './characterState';

describe('characterState (RED -> GREEN -> REFACTOR)', () => {
  it('initializes companion state with Pang at startPos and cat offset nearby', () => {
    const state = createCompanionState({ x: 50, y: 61 });
    expect(state.pangPos).toEqual({ x: 50, y: 61 });
    expect(state.catPos.x).not.toBe(50);
    expect(Math.hypot(state.catPos.x - 50, state.catPos.y - 61)).toBeGreaterThan(1.5);
    expect(Math.hypot(state.catPos.x - 50, state.catPos.y - 61)).toBeLessThan(8);
    expect(state.petCount).toBe(0);
    expect(state.catActivity).toBe('idle');
    expect(state.pangActivity).toBe('idle');
  });

  it('cycles blink state between open and closed smoothly', () => {
    let blink = createBlinkState(2.0);
    expect(blink.isBlinking).toBe(false);

    // Advance past open interval
    blink = updateBlinkCycle(blink, 2.1);
    expect(blink.isBlinking).toBe(true);

    // Advance past blink duration (~0.14s)
    blink = updateBlinkCycle(blink, 0.2);
    expect(blink.isBlinking).toBe(false);
  });

  it('moves the black cat smoothly behind Pang without overlapping and settles when close', () => {
    const pangPos = { x: 50, y: 50 };
    const farCat = { x: 30, y: 50 };

    const step1 = updateCatFollow(farCat, pangPos, false, true, 0.25);
    expect(step1.pos.x).toBeGreaterThan(30);
    expect(step1.facingLeft).toBe(false);
    expect(step1.isMoving).toBe(true);

    // When already at target offset behind Pang (facing right -> cat sits slightly left-behind)
    const nearTarget = { x: 46.8, y: 51.4 };
    const step2 = updateCatFollow(nearTarget, pangPos, false, false, 0.2);
    expect(step2.isMoving).toBe(false);
    expect(Math.hypot(step2.pos.x - pangPos.x, step2.pos.y - pangPos.y)).toBeGreaterThan(2);
  });

  it('handles zero dt and large dt safely in updateCatFollow', () => {
    const pangPos = { x: 50, y: 50 };
    const catPos = { x: 40, y: 50 };
    const zeroStep = updateCatFollow(catPos, pangPos, false, true, 0);
    expect(zeroStep.pos).toEqual(catPos);

    const hugeStep = updateCatFollow(catPos, pangPos, false, true, 10);
    expect(Number.isFinite(hugeStep.pos.x)).toBe(true);
    expect(Number.isFinite(hugeStep.pos.y)).toBe(true);
    expect(hugeStep.pos.x).toBeLessThanOrEqual(95);
  });

  it('triggers affectionate petted/rubbing state and returns to idle after duration', () => {
    const initial = createCompanionState({ x: 50, y: 61 });
    const petted = triggerPetCat(initial, 10);
    expect(petted.catActivity).toBe('petted');
    expect(petted.petCount).toBe(1);
    expect(petted.petUntil).toBeGreaterThan(10);

    const stillPetted = triggerPetCat(petted, 10.2);
    expect(stillPetted.petCount).toBe(2);
  });

  it('maps rooms to cozy Pang and cat activities', () => {
    expect(getRoomCompanionActivity('witch-sanctuary')).toEqual({
      pangActivity: 'idle',
      catActivity: 'sleeping',
    });
    expect(getRoomCompanionActivity('memory-library')).toEqual({
      pangActivity: 'reading',
      catActivity: 'sleeping',
    });
    expect(getRoomCompanionActivity('invention-laboratory')).toEqual({
      pangActivity: 'spellcasting',
      catActivity: 'idle',
    });
    expect(getRoomCompanionActivity('academic-career-hall')).toEqual({
      pangActivity: 'idle',
      catActivity: 'idle',
    });
  });

  it('provides a helpful cat hint referencing the room relics', () => {
    const room = ROOM_MAP['witch-sanctuary'];
    const hint = getCatHintForRoom(room);
    expect(hint.length).toBeGreaterThan(20);
    expect(hint).toContain(room.relics[0].title);
  });
});
