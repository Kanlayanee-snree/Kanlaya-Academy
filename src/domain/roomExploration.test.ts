import { describe, expect, it } from 'vitest';
import { ROOM_MAP } from '../data/academyData';
import {
  computeRoomCameraTransform,
  computeZoneStandPosition,
  findNearestRelic,
  getRoomSpawnPosition,
  getRoomWalkBounds,
  stepRoomAvatar,
} from './roomExploration';

describe('roomExploration (RED -> GREEN -> REFACTOR)', () => {
  it('computes walkable 3D isometric floor bounds for rooms', () => {
    expect(getRoomWalkBounds(ROOM_MAP['academic-career-hall'], false)).toEqual({
      minX: 16,
      maxX: 84,
      minY: 46,
      maxY: 84,
    });
    expect(getRoomWalkBounds(ROOM_MAP['tree-of-knowledge'], false)).toEqual({
      minX: 16,
      maxX: 84,
      minY: 46,
      maxY: 84,
    });
  });

  it('spawns Pang inside the room walkable floor bounds', () => {
    for (const room of Object.values(ROOM_MAP)) {
      const bounds = getRoomWalkBounds(room, false);
      const spawn = getRoomSpawnPosition(room);
      expect(spawn.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(spawn.x).toBeLessThanOrEqual(bounds.maxX);
      expect(spawn.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(spawn.y).toBeLessThanOrEqual(bounds.maxY);
    }
  });

  it('moves Pang via keyboard or click target and clamps inside bounds', () => {
    const bounds = getRoomWalkBounds(ROOM_MAP['academic-career-hall'], false);
    const start = { x: 50, y: 70 };

    const keyStep = stepRoomAvatar(start, null, new Set(['d']), bounds, 0.25);
    expect(keyStep.pos.x).toBeGreaterThan(50);
    expect(keyStep.facingLeft).toBe(false);
    expect(keyStep.isWalking).toBe(true);
    expect(keyStep.arrived).toBe(false);

    const clampedStep = stepRoomAvatar(
      { x: 83.9, y: 70 },
      null,
      new Set(['d']),
      bounds,
      0.5
    );
    expect(clampedStep.pos.x).toBe(bounds.maxX);

    const targetStep = stepRoomAvatar(
      { x: 30, y: 70 },
      { x: 30.4, y: 70.1 },
      new Set(),
      bounds,
      0.2
    );
    expect(targetStep.arrived).toBe(true);
    expect(targetStep.isWalking).toBe(false);
    expect(targetStep.pos).toEqual({ x: 30.4, y: 70.1 });
  });

  it('handles zero or non-finite dt safely in stepRoomAvatar', () => {
    const bounds = getRoomWalkBounds(ROOM_MAP['tree-of-knowledge'], false);
    const start = { x: 50, y: 68 };
    const zero = stepRoomAvatar(start, { x: 70, y: 68 }, new Set(), bounds, 0);
    expect(zero.pos).toEqual(start);
    expect(zero.isWalking).toBe(false);
  });

  it('finds the nearest relic within maxDist or returns null', () => {
    const room = ROOM_MAP['academic-career-hall'];
    const trophy = room.relics[0]; // x: 24, y: 44
    const near = findNearestRelic({ x: 26, y: 47 }, room.relics, 12);
    expect(near?.id).toBe(trophy.id);

    const far = findNearestRelic({ x: 50, y: 82 }, room.relics, 6);
    expect(far).toBeNull();
  });

  it('computes zoomed camera transform when a relic zone is focused', () => {
    const room = ROOM_MAP['academic-career-hall'];
    const trophy = room.relics[0]; // x: 24, y: 44

    const focused = computeRoomCameraTransform(room, trophy, false);
    expect(focused.scale).toBe(1.9);
    expect(focused.originX).toBe(24);
    expect(focused.originY).toBe(44);
    expect(focused.transform).toContain('scale(1.9)');

    const chamber = computeRoomCameraTransform(room, null, false);
    expect(chamber.scale).toBe(1.06);
    expect(chamber.originX).toBe(50);
    expect(chamber.originY).toBe(50);

    const fullWing = computeRoomCameraTransform(room, null, true);
    expect(fullWing.scale).toBe(1);
    expect(fullWing.originX).toBe(50);
    expect(fullWing.originY).toBe(50);
  });

  it('places Pang cleanly beside left, center, and right props facing toward them', () => {
    const bounds = getRoomWalkBounds(ROOM_MAP['memory-library'], false);

    const leftStand = computeZoneStandPosition({ x: 24, y: 44 }, bounds);
    expect(leftStand.pos.x).toBeGreaterThanOrEqual(bounds.minX);
    expect(leftStand.pos.x).toBeLessThanOrEqual(bounds.maxX);
    expect(Math.abs(leftStand.pos.x - 24)).toBeGreaterThanOrEqual(9);
    expect(leftStand.facingLeft).toBe(true);

    const centerStand = computeZoneStandPosition({ x: 50, y: 58 }, bounds);
    expect(Math.abs(centerStand.pos.x - 50)).toBeGreaterThanOrEqual(9);
    expect(centerStand.facingLeft).toBe(true);

    const rightStand = computeZoneStandPosition({ x: 74, y: 45 }, bounds);
    expect(Math.abs(rightStand.pos.x - 74)).toBeGreaterThanOrEqual(9);
    expect(rightStand.facingLeft).toBe(false);
  });
});
