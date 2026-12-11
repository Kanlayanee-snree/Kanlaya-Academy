import type { RoomId } from '../data/academyData';

export interface VisitorProgressState {
  stardust: number;
  solvedRoomIds: RoomId[];
  inspectedRelicIds: string[];
  badges: string[];
}

export interface RewardResult {
  state: VisitorProgressState;
  awardedStardust: number;
}

const SPELL_REWARD_STARDUST = 25;
const RELIC_REWARD_STARDUST = 10;

export function createInitialVisitorProgress(): VisitorProgressState {
  return {
    stardust: 0,
    solvedRoomIds: [],
    inspectedRelicIds: [],
    badges: [],
  };
}

function computeBadges(solvedCount: number, inspectedCount: number, current: string[]): string[] {
  const next = new Set(current);
  if (solvedCount >= 1) next.add('First Spell');
  if (solvedCount >= 3) next.add('Arcane Navigator');
  if (solvedCount >= 6) next.add('Master of Kanlaya');
  if (inspectedCount >= 5) next.add('Curious Scholar');
  return Array.from(next);
}

/**
 * Award Stardust when a visitor solves a destination's math spell.
 * Skipping or re-solving an already completed room awards 0 Stardust.
 */
export function awardSpellCompletion(
  state: VisitorProgressState,
  roomId: RoomId,
  skipped: boolean
): RewardResult {
  if (skipped || state.solvedRoomIds.includes(roomId)) {
    return { state, awardedStardust: 0 };
  }

  const solvedRoomIds = [...state.solvedRoomIds, roomId];
  const badges = computeBadges(solvedRoomIds.length, state.inspectedRelicIds.length, state.badges);
  return {
    awardedStardust: SPELL_REWARD_STARDUST,
    state: {
      ...state,
      stardust: state.stardust + SPELL_REWARD_STARDUST,
      solvedRoomIds,
      badges,
    },
  };
}

/**
 * Award Stardust once per newly inspected relic/zone inside any chamber.
 */
export function awardRelicInspection(
  state: VisitorProgressState,
  relicId: string
): RewardResult {
  if (state.inspectedRelicIds.includes(relicId)) {
    return { state, awardedStardust: 0 };
  }

  const inspectedRelicIds = [...state.inspectedRelicIds, relicId];
  const badges = computeBadges(state.solvedRoomIds.length, inspectedRelicIds.length, state.badges);
  return {
    awardedStardust: RELIC_REWARD_STARDUST,
    state: {
      ...state,
      stardust: state.stardust + RELIC_REWARD_STARDUST,
      inspectedRelicIds,
      badges,
    },
  };
}
