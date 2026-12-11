import type { AcademyRoom, RoomId } from '../data/academyData';

export interface WorldPoint {
  x: number;
  y: number;
}

export type PangActivity = 'idle' | 'walking' | 'spellcasting' | 'reading' | 'gardening';
export type CatActivity = 'idle' | 'walking' | 'sleeping' | 'petted' | 'rubbing';

export interface BlinkState {
  isBlinking: boolean;
  timer: number;
  nextInterval: number;
}

export interface CompanionState {
  pangPos: WorldPoint;
  catPos: WorldPoint;
  pangFacingLeft: boolean;
  catFacingLeft: boolean;
  pangActivity: PangActivity;
  catActivity: CatActivity;
  petCount: number;
  petUntil: number;
}

export interface CatFollowResult {
  pos: WorldPoint;
  facingLeft: boolean;
  isMoving: boolean;
}

const BLINK_DURATION_SECONDS = 0.14;
const DEFAULT_OPEN_INTERVAL_SECONDS = 3.2;
const PET_DURATION_SECONDS = 1.65;
const CAT_OFFSET_X = 3.2;
const CAT_OFFSET_Y = 1.4;
const CAT_MIN_SEPARATION = 2.4;
const CAT_SETTLE_DISTANCE = 0.45;
const CAT_FOLLOW_SPEED = 20.5;
const MAX_DT_SECONDS = 0.1;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Create the initial companion state with Pang at `startPos` and her black cat
 * perched affectionately beside her without overlapping.
 */
export function createCompanionState(startPos: WorldPoint): CompanionState {
  return {
    pangPos: { ...startPos },
    catPos: {
      x: clamp(startPos.x + CAT_OFFSET_X, 6, 94),
      y: clamp(startPos.y + CAT_OFFSET_Y, 15, 95),
    },
    pangFacingLeft: false,
    catFacingLeft: false,
    pangActivity: 'idle',
    catActivity: 'idle',
    petCount: 0,
    petUntil: 0,
  };
}

/**
 * Create a blink timer state with an optional initial open-eye interval.
 */
export function createBlinkState(nextInterval = DEFAULT_OPEN_INTERVAL_SECONDS): BlinkState {
  return {
    isBlinking: false,
    timer: 0,
    nextInterval: Math.max(0.5, nextInterval),
  };
}

/**
 * Advance the periodic eye-blink cycle by `dt` seconds.
 */
export function updateBlinkCycle(state: BlinkState, dt: number): BlinkState {
  if (dt <= 0 || !Number.isFinite(dt)) {
    return state;
  }

  const safeDt = Math.min(dt, 5);
  let timer = state.timer + safeDt;

  if (!state.isBlinking && timer >= state.nextInterval) {
    timer -= state.nextInterval;
    return {
      isBlinking: true,
      timer,
      nextInterval: state.nextInterval,
    };
  }

  if (state.isBlinking && timer >= BLINK_DURATION_SECONDS) {
    timer -= BLINK_DURATION_SECONDS;
    return {
      isBlinking: false,
      timer,
      nextInterval: state.nextInterval,
    };
  }

  return {
    ...state,
    timer,
  };
}

/**
 * Move the black cat familiar smoothly toward an affectionate trailing offset
 * behind Pang, ensuring she stays nearby without overlapping Pang's sprite.
 */
export function updateCatFollow(
  catPos: WorldPoint,
  pangPos: WorldPoint,
  pangFacingLeft: boolean,
  isPangWalking: boolean,
  dt: number
): CatFollowResult {
  if (dt <= 0 || !Number.isFinite(dt)) {
    return {
      pos: { ...catPos },
      facingLeft: pangFacingLeft,
      isMoving: false,
    };
  }

  const safeDt = Math.min(dt, MAX_DT_SECONDS);
  // Trail slightly behind Pang based on her facing direction.
  const targetX = clamp(
    pangPos.x + (pangFacingLeft ? CAT_OFFSET_X : -CAT_OFFSET_X),
    6,
    94
  );
  const targetY = clamp(pangPos.y + CAT_OFFSET_Y, 15, 95);

  const dx = targetX - catPos.x;
  const dy = targetY - catPos.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= CAT_SETTLE_DISTANCE && !isPangWalking) {
    return {
      pos: { ...catPos },
      facingLeft: pangFacingLeft,
      isMoving: false,
    };
  }

  if (dist <= 0.001) {
    return {
      pos: { ...catPos },
      facingLeft: pangFacingLeft,
      isMoving: false,
    };
  }

  const step = Math.min(dist, CAT_FOLLOW_SPEED * safeDt);
  let nextX = catPos.x + (dx / dist) * step;
  let nextY = catPos.y + (dy / dist) * step;

  // Enforce minimum separation so the cat never overlaps Pang's center.
  const pangDx = nextX - pangPos.x;
  const pangDy = nextY - pangPos.y;
  const pangDist = Math.hypot(pangDx, pangDy);
  if (pangDist > 0 && pangDist < CAT_MIN_SEPARATION) {
    const pushScale = CAT_MIN_SEPARATION / pangDist;
    nextX = pangPos.x + pangDx * pushScale;
    nextY = pangPos.y + pangDy * pushScale;
  }

  return {
    pos: {
      x: clamp(nextX, 5, 95),
      y: clamp(nextY, 14, 95),
    },
    facingLeft: Math.abs(dx) > 0.15 ? dx < 0 : pangFacingLeft,
    isMoving: dist > CAT_SETTLE_DISTANCE,
  };
}

/**
 * Trigger an affectionate petting reaction on the black cat familiar.
 */
export function triggerPetCat(state: CompanionState, nowSeconds: number): CompanionState {
  return {
    ...state,
    catActivity: 'petted',
    petCount: state.petCount + 1,
    petUntil: nowSeconds + PET_DURATION_SECONDS,
  };
}

/**
 * Return cozy, room-specific activities for Pang and her black cat familiar
 * when inspecting an interior chamber.
 */
export function getRoomCompanionActivity(roomId: RoomId): {
  pangActivity: PangActivity;
  catActivity: CatActivity;
} {
  switch (roomId) {
    case 'witch-sanctuary':
      return { pangActivity: 'idle', catActivity: 'sleeping' };
    case 'memory-library':
      return { pangActivity: 'reading', catActivity: 'sleeping' };
    case 'invention-laboratory':
    case 'tree-of-knowledge':
    case 'observatory-quests':
      return { pangActivity: 'spellcasting', catActivity: 'idle' };
    default:
      return { pangActivity: 'idle', catActivity: 'idle' };
  }
}

/**
 * Generate an affectionate, optional hint from Pang's black cat familiar
 * guiding visitors toward examinable objects in the current room.
 */
export function getCatHintForRoom(room: AcademyRoom): string {
  const firstRelic = room.relics[0];
  if (!firstRelic) {
    return `Meow~ Look closely around ${room.shortName} to uncover Pang's stories.`;
  }

  return `Meow~ Try inspecting "${firstRelic.title}" first, or tap the numbered markers around ${room.shortName} to explore ${room.relics.length} discoveries.`;
}
