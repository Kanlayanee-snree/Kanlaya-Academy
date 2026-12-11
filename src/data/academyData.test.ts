import { describe, expect, it } from 'vitest';
import {
  ACADEMY_ROOMS,
  WAYPOINTS,
  findWaypointPath,
} from './academyData';

describe('academyData 6-room structure', () => {
  it('defines 6 rooms with unique order numbers 1 through 6', () => {
    expect(ACADEMY_ROOMS).toHaveLength(6);
    const orders = ACADEMY_ROOMS.map((room) => room.order).sort((a, b) => a - b);
    expect(orders).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('connects tree_courtyard to every room waypoint', () => {
    for (const room of ACADEMY_ROOMS) {
      expect(WAYPOINTS[room.waypointId]).toBeDefined();
      const path = findWaypointPath('tree_courtyard', room.waypointId);
      expect(path.length).toBeGreaterThanOrEqual(1);
      expect(path[path.length - 1].id).toBe(room.waypointId);
    }
  });
});
