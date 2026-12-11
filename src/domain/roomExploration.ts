import type { AcademyRoom, RoomRelic } from '../data/academyData';
import type { WorldPoint } from './characterState';

export interface WalkBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface RoomStepResult {
  pos: WorldPoint;
  facingLeft: boolean;
  isWalking: boolean;
  arrived: boolean;
}

export interface RoomCameraTransform {
  scale: number;
  originX: number;
  originY: number;
  transform: string;
  transformOrigin: string;
}

const ROOM_KEY_SPEED = 24;
const ROOM_CLICK_SPEED = 28;
const ARRIVE_THRESHOLD = 1.1;
const MAX_DT_SECONDS = 0.1;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Compute walkable floor percentage bounds for a room cutaway scene.
 * Left- and right-focused wings constrain movement to their side unless `fullWingView` is enabled.
 */
export function getRoomWalkBounds(room: AcademyRoom, fullWingView: boolean): WalkBounds {
  if (fullWingView || room.interiorFocus === 'center') {
    return { minX: 16, maxX: 84, minY: 46, maxY: 84 };
  }
  if (room.interiorFocus === 'left') {
    return { minX: 8, maxX: 48, minY: 36, maxY: 86 };
  }
  return { minX: 52, maxX: 92, minY: 36, maxY: 86 };
}

/**
 * Return a comfortable starting floor coordinate for Pang inside the given room.
 */
export function getRoomSpawnPosition(room: AcademyRoom): WorldPoint {
  if (room.interiorFocus === 'left') {
    return { x: 26, y: 72 };
  }
  if (room.interiorFocus === 'right') {
    return { x: 74, y: 72 };
  }
  return { x: 50, y: 74 };
}

/**
 * Advance Pang's position inside a room via keyboard input or a click target,
 * clamping strictly within `bounds`.
 */
export function stepRoomAvatar(
  pos: WorldPoint,
  target: WorldPoint | null,
  keysPressed: Set<string>,
  bounds: WalkBounds,
  dt: number
): RoomStepResult {
  if (dt <= 0 || !Number.isFinite(dt)) {
    return {
      pos: { ...pos },
      facingLeft: false,
      isWalking: false,
      arrived: false,
    };
  }

  const safeDt = Math.min(dt, MAX_DT_SECONDS);
  let moveX = 0;
  let moveY = 0;
  if (keysPressed.has('a') || keysPressed.has('arrowleft')) moveX -= 1;
  if (keysPressed.has('d') || keysPressed.has('arrowright')) moveX += 1;
  if (keysPressed.has('w') || keysPressed.has('arrowup')) moveY -= 1;
  if (keysPressed.has('s') || keysPressed.has('arrowdown')) moveY += 1;

  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    const nx = pos.x + (moveX / len) * ROOM_KEY_SPEED * safeDt;
    const ny = pos.y + (moveY / len) * ROOM_KEY_SPEED * safeDt;
    return {
      pos: {
        x: clamp(nx, bounds.minX, bounds.maxX),
        y: clamp(ny, bounds.minY, bounds.maxY),
      },
      facingLeft: moveX < 0,
      isWalking: true,
      arrived: false,
    };
  }

  if (target) {
    const clampedTargetX = clamp(target.x, bounds.minX, bounds.maxX);
    const clampedTargetY = clamp(target.y, bounds.minY, bounds.maxY);
    const dx = clampedTargetX - pos.x;
    const dy = clampedTargetY - pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= Math.max(ARRIVE_THRESHOLD, ROOM_CLICK_SPEED * safeDt)) {
      return {
        pos: { x: clampedTargetX, y: clampedTargetY },
        facingLeft: Math.abs(dx) > 0.1 ? dx < 0 : false,
        isWalking: false,
        arrived: true,
      };
    }

    return {
      pos: {
        x: clamp(pos.x + (dx / dist) * ROOM_CLICK_SPEED * safeDt, bounds.minX, bounds.maxX),
        y: clamp(pos.y + (dy / dist) * ROOM_CLICK_SPEED * safeDt, bounds.minY, bounds.maxY),
      },
      facingLeft: dx < 0,
      isWalking: true,
      arrived: false,
    };
  }

  return {
    pos: { ...pos },
    facingLeft: false,
    isWalking: false,
    arrived: false,
  };
}

/**
 * Find the closest examinable object/zone within `maxDist` percentage units.
 */
export function findNearestRelic(
  pos: WorldPoint,
  relics: RoomRelic[],
  maxDist = 11
): RoomRelic | null {
  let closest: RoomRelic | null = null;
  let best = maxDist;
  for (const relic of relics) {
    const dist = Math.hypot(relic.x - pos.x, relic.y - pos.y);
    if (dist <= best) {
      best = dist;
      closest = relic;
    }
  }
  return closest;
}

/**
 * Compute CSS transform and transform-origin for smooth RPG room camera zooming.
 * Focusing a zone zooms in closely on that shelf/desk above the bottom info drawer.
 */
export function computeRoomCameraTransform(
  room: AcademyRoom,
  focusedRelic: RoomRelic | null,
  fullWingView: boolean
): RoomCameraTransform {
  if (focusedRelic) {
    const originX = clamp(focusedRelic.x, 12, 88);
    const originY = clamp(focusedRelic.y, 18, 72);
    return {
      scale: 1.9,
      originX,
      originY,
      transform: 'scale(1.9)',
      transformOrigin: `${originX}% ${originY}%`,
    };
  }

  if (fullWingView) {
    return {
      scale: 1,
      originX: 50,
      originY: 50,
      transform: 'scale(1)',
      transformOrigin: '50% 50%',
    };
  }

  if (room.interiorFocus === 'left') {
    return {
      scale: 1.32,
      originX: 14,
      originY: 52,
      transform: 'scale(1.32)',
      transformOrigin: '14% 52%',
    };
  }

  if (room.interiorFocus === 'right') {
    return {
      scale: 1.32,
      originX: 86,
      originY: 52,
      transform: 'scale(1.32)',
      transformOrigin: '86% 52%',
    };
  }

  return {
    scale: 1.06,
    originX: 50,
    originY: 50,
    transform: 'scale(1.06)',
    transformOrigin: '50% 50%',
  };
}

/**
 * Compute a standing floor position beside a focused prop so Pang never stands
 * directly behind the zone pin or covers the inspected 3D furniture.
 */
export function computeZoneStandPosition(
  relic: Pick<RoomRelic, 'x' | 'y'>,
  bounds: WalkBounds
): { pos: WorldPoint; facingLeft: boolean } {
  const isRightSideProp = relic.x > 60;
  const offsetX = isRightSideProp ? -11 : relic.x < 50 ? 11 : 12;
  return {
    pos: {
      x: clamp(relic.x + offsetX, bounds.minX, bounds.maxX),
      y: clamp(relic.y + 11, bounds.minY, bounds.maxY),
    },
    facingLeft: !isRightSideProp,
  };
}
