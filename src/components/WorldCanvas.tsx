import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ACADEMY_ROOMS,
  AcademyRoom,
  RoomId,
  WAYPOINTS,
  WORLD_MAP_IMAGE,
  findNearestWaypoint,
  findWaypointPath,
} from '../data/academyData';
import {
  BlinkState,
  createBlinkState,
  updateBlinkCycle,
  updateCatFollow,
} from '../domain/characterState';
import {
  drawCatFamiliarSprite,
  drawPangSprite,
  isPointNearCat,
} from '../rendering/characterRenderer';
import { getThemeCanvasColors } from '../theme/tokens';
import { soundEngine } from '../utils/soundEngine';

interface WorldCanvasProps {
  rooms?: AcademyRoom[];
  visitedRooms: RoomId[];
  activeRoomId: RoomId | null;
  pendingTravelRoomId: RoomId | null;
  petCatTrigger?: number;
  pureView: boolean;
  showMarkers: boolean;
  zoomLevel: 1 | 1.55;
  onArriveAtRoom: (roomId: RoomId) => void;
  onRequestRoomTravel?: (room: AcademyRoom) => void;
  onClearPendingTravel: () => void;
  onHoverRoomChange: (room: AcademyRoom | null) => void;
  onNearbyRoomChange: (room: AcademyRoom | null) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Firefly {
  angle: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  phase: number;
  size: number;
  originX: number;
  originY: number;
  isVioletMote: boolean;
}

interface Sparkle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface HeartParticle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface Star {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
}

const CANDLE_GLOWS: Array<{ x: number; y: number; r: number; intensity: number; violet?: boolean }> = [
  { x: 50, y: 49, r: 9.5, intensity: 0.24 }, // Tree of Knowledge golden canopy
  { x: 16.5, y: 78, r: 6.5, intensity: 0.16 }, // Entrance Hall
  { x: 26.5, y: 56, r: 8, intensity: 0.18 }, // Academic Great Hall
  { x: 36, y: 30, r: 7, intensity: 0.16 }, // Professional Wing
  { x: 64.5, y: 27, r: 8, intensity: 0.17 }, // Memory Library
  { x: 72.5, y: 31, r: 5, intensity: 0.15 }, // Witch Bedroom window
  { x: 65, y: 74, r: 7.5, intensity: 0.18 }, // Invention Lab
  { x: 86.5, y: 69, r: 7, intensity: 0.17 }, // Botanical Greenhouse
  { x: 55.8, y: 14, r: 9.5, intensity: 0.2, violet: true }, // Astronomy Tower violet lunar aura
  { x: 42, y: 22, r: 11, intensity: 0.14, violet: true }, // Upper castle twilight spires
];

export const WorldCanvas: React.FC<WorldCanvasProps> = ({
  rooms = ACADEMY_ROOMS,
  visitedRooms,
  activeRoomId,
  pendingTravelRoomId,
  petCatTrigger = 0,
  pureView,
  showMarkers,
  zoomLevel,
  onArriveAtRoom,
  onRequestRoomTravel,
  onClearPendingTravel,
  onHoverRoomChange,
  onNearbyRoomChange,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageError, setImageError] = useState(false);
  const [hoveredRoomId, setHoveredRoomId] = useState<RoomId | null>(null);
  const [nearbyRoom, setNearbyRoom] = useState<AcademyRoom | null>(null);
  const [cameraOrigin, setCameraOrigin] = useState<Point>({ x: 50, y: 52 });

  // Mutable simulation refs for crisp 60fps animation without React re-render overhead
  const avatarPosRef = useRef<Point>({ x: 50, y: 61 });
  const catPosRef = useRef<Point>({ x: 46.8, y: 62.4 });
  const facingLeftRef = useRef<boolean>(false);
  const catFacingLeftRef = useRef<boolean>(false);
  const walkPhaseRef = useRef<number>(0);
  const pangBlinkRef = useRef<BlinkState>(createBlinkState(3.4));
  const catBlinkRef = useRef<BlinkState>(createBlinkState(2.7));
  const petUntilRef = useRef<number>(0);
  const spellCastUntilRef = useRef<number>(0);
  const heartsRef = useRef<HeartParticle[]>([]);
  const pathQueueRef = useRef<Point[]>([]);
  const targetRoomOnArrivalRef = useRef<RoomId | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const sparklesRef = useRef<Sparkle[]>([]);
  const lastStepSoundRef = useRef<number>(0);
  const lastSparkleRef = useRef<number>(0);
  const hoveredRoomRef = useRef<RoomId | null>(null);
  const visitedCountRef = useRef<number>(visitedRooms.length);
  const activeRoomRef = useRef<RoomId | null>(activeRoomId);
  const pureViewRef = useRef<boolean>(pureView);
  const nearbyRoomRef = useRef<RoomId | null>(null);

  useEffect(() => {
    visitedCountRef.current = visitedRooms.length;
  }, [visitedRooms]);

  useEffect(() => {
    activeRoomRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    pureViewRef.current = pureView;
  }, [pureView]);

  useEffect(() => {
    hoveredRoomRef.current = hoveredRoomId;
  }, [hoveredRoomId]);

  // Trigger affectionate petting animation & floating pixel hearts on the black cat
  const triggerPetAnimation = useCallback(() => {
    const nowSec = performance.now() / 1000;
    petUntilRef.current = nowSec + 1.65;
    for (let i = 0; i < 4; i++) {
      heartsRef.current.push({
        x: catPosRef.current.x + (Math.random() - 0.5) * 2.2,
        y: catPosRef.current.y - 1.6 - Math.random() * 1.1,
        life: -i * 0.12,
        maxLife: 1.15,
      });
    }
    soundEngine.playCatPurr();
  }, []);

  useEffect(() => {
    if (petCatTrigger > 0) {
      triggerPetAnimation();
    }
  }, [petCatTrigger, triggerPetAnimation]);

  // Trigger waypoint walk to a room
  const walkToRoom = useCallback(
    (room: AcademyRoom, openOnArrival: boolean) => {
      const startWp = findNearestWaypoint(avatarPosRef.current.x, avatarPosRef.current.y);
      const path = findWaypointPath(startWp.id, room.waypointId);
      const pts: Point[] = path.map((wp) => ({ x: wp.x, y: wp.y }));
      const endPt = pts[pts.length - 1] ?? { x: room.mapX, y: room.mapY };
      const dist = Math.hypot(endPt.x - avatarPosRef.current.x, endPt.y - avatarPosRef.current.y);
      setCameraOrigin({ x: room.focusOriginX, y: room.focusOriginY });
      spellCastUntilRef.current = performance.now() / 1000 + 0.6;
      soundEngine.playSpellCast();

      if (dist < 2.2) {
        pathQueueRef.current = [];
        targetRoomOnArrivalRef.current = null;
        if (openOnArrival) {
          onArriveAtRoom(room.id);
        }
        return;
      }

      pathQueueRef.current = pts;
      targetRoomOnArrivalRef.current = openOnArrival ? room.id : null;
      soundEngine.playChime(440, 0.03);
    },
    [onArriveAtRoom]
  );

  // External travel request (e.g., from Rooms directory, Quick-Travel, or Portfolio)
  useEffect(() => {
    if (!pendingTravelRoomId) return;
    const room = ACADEMY_ROOMS.find((r) => r.id === pendingTravelRoomId);
    if (room) {
      walkToRoom(room, true);
    }
    onClearPendingTravel();
  }, [pendingTravelRoomId, walkToRoom, onClearPendingTravel]);

  // Keyboard WASD / Arrow walking + E/Enter to inspect nearby room
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeRoomRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        keysPressedRef.current.add(key);
        pathQueueRef.current = [];
        targetRoomOnArrivalRef.current = null;
      } else if ((key === 'e' || key === 'enter') && nearbyRoomRef.current) {
        e.preventDefault();
        onArriveAtRoom(nearbyRoomRef.current);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysPressedRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onArriveAtRoom]);

  // Main requestAnimationFrame world & violet-fantasy particle simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getThemeCanvasColors();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Seed ambient golden fireflies around Tree of Knowledge & violet fairy dust across castle
    const fireflies: Firefly[] = Array.from({ length: 52 }, (_, idx) => {
      const aroundTree = idx < 26;
      const isVioletMote = idx >= 34;
      return {
        angle: Math.random() * Math.PI * 2,
        radiusX: aroundTree ? 3 + Math.random() * 11 : 12 + Math.random() * 36,
        radiusY: aroundTree ? 4 + Math.random() * 13 : 8 + Math.random() * 24,
        speed: (0.18 + Math.random() * 0.35) * (Math.random() > 0.5 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        size: isVioletMote ? 1.6 + Math.random() * 2 : 1.4 + Math.random() * 1.8,
        originX: aroundTree ? 50 : 50 + (Math.random() - 0.5) * 52,
        originY: aroundTree ? 49 : isVioletMote ? 38 + (Math.random() - 0.5) * 28 : 66 + (Math.random() - 0.5) * 20,
        isVioletMote,
      };
    });

    // Seed gentle stars across upper sky
    const stars: Star[] = Array.from({ length: 42 }, () => ({
      x: 2 + Math.random() * 96,
      y: 2 + Math.random() * 19,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.6,
      size: 1 + Math.random() * 1.5,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const syncCanvasSize = () => {
      const parent = stageRef.current;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncCanvasSize();
    const resizeObserver = new ResizeObserver(syncCanvasSize);
    if (stageRef.current) {
      resizeObserver.observe(stageRef.current);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Update avatar movement (keyboard OR waypoint queue)
      let isWalking = false;
      const keys = keysPressedRef.current;
      let moveX = 0;
      let moveY = 0;
      if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveX += 1;
      if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
      if (keys.has('s') || keys.has('arrowdown')) moveY += 1;

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        const speed = 17.5;
        const nx = (moveX / len) * speed * dt;
        const ny = (moveY / len) * speed * dt * 1.15;
        avatarPosRef.current = {
          x: Math.max(9, Math.min(91, avatarPosRef.current.x + nx)),
          y: Math.max(16, Math.min(93, avatarPosRef.current.y + ny)),
        };
        if (moveX < 0) facingLeftRef.current = true;
        if (moveX > 0) facingLeftRef.current = false;
        isWalking = true;
      } else if (pathQueueRef.current.length > 0) {
        const nextPt = pathQueueRef.current[0];
        const dx = nextPt.x - avatarPosRef.current.x;
        const dy = nextPt.y - avatarPosRef.current.y;
        const dist = Math.hypot(dx, dy);
        const speed = 22;
        if (dist <= speed * dt + 0.35) {
          avatarPosRef.current = { x: nextPt.x, y: nextPt.y };
          pathQueueRef.current.shift();
          if (pathQueueRef.current.length === 0 && targetRoomOnArrivalRef.current) {
            const arrivedId = targetRoomOnArrivalRef.current;
            targetRoomOnArrivalRef.current = null;
            onArriveAtRoom(arrivedId);
          }
        } else {
          avatarPosRef.current = {
            x: avatarPosRef.current.x + (dx / dist) * speed * dt,
            y: avatarPosRef.current.y + (dy / dist) * speed * dt,
          };
          if (Math.abs(dx) > 0.2) {
            facingLeftRef.current = dx < 0;
          }
          isWalking = true;
        }
      }

      if (isWalking) {
        walkPhaseRef.current += dt * 7.5;
        if (t - lastStepSoundRef.current > 0.28) {
          soundEngine.playFootstep();
          lastStepSoundRef.current = t;
        }
        if (!prefersReducedMotion && t - lastSparkleRef.current > 0.14) {
          sparklesRef.current.push({
            x: avatarPosRef.current.x + (Math.random() - 0.5) * 0.7,
            y: avatarPosRef.current.y + 0.4,
            life: 0,
            maxLife: 0.75,
          });
          lastSparkleRef.current = t;
        }
      }

      // Check proximity to nearest room for keyboard prompt
      let closestRoom: AcademyRoom | null = null;
      let closestDist = 9.5;
      for (const room of ACADEMY_ROOMS) {
        const wp = WAYPOINTS[room.waypointId];
        const d = Math.hypot(
          (wp ? wp.x : room.mapX) - avatarPosRef.current.x,
          (wp ? wp.y : room.mapY) - avatarPosRef.current.y
        );
        if (d < closestDist) {
          closestDist = d;
          closestRoom = room;
        }
      }
      const nextNearbyId = closestRoom ? closestRoom.id : null;
      if (nextNearbyId !== nearbyRoomRef.current) {
        nearbyRoomRef.current = nextNearbyId;
        setNearbyRoom(closestRoom);
        onNearbyRoomChange(closestRoom);
      }

      // 2. Subtle starry sky twinkles
      if (!prefersReducedMotion) {
        for (const star of stars) {
          const alpha = 0.22 + 0.6 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
          const sx = (star.x / 100) * w;
          const sy = (star.y / 100) * h;
          const r = star.size * (w / 1400);
          ctx.fillStyle = `rgba(${colors.starlightRgb}, ${alpha})`;
          ctx.fillRect(Math.round(sx), Math.round(sy), Math.max(1, Math.round(r)), Math.max(1, Math.round(r)));
        }
      }

      // 3. Warm flickering candlelight room radiance & violet lunar castle aura
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const treeBloomBoost = 1 + (visitedCountRef.current / ACADEMY_ROOMS.length) * 0.45;
      for (let i = 0; i < CANDLE_GLOWS.length; i++) {
        const g = CANDLE_GLOWS[i];
        const flicker = prefersReducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * (2.2 + i * 0.4) + i * 1.7);
        const boost = i === 0 ? treeBloomBoost : 1;
        const gx = (g.x / 100) * w;
        const gy = (g.y / 100) * h;
        const radius = (g.r / 100) * w * boost;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
        if (g.violet) {
          grad.addColorStop(0, `rgba(${colors.amethystGlowRgb}, ${g.intensity * flicker})`);
          grad.addColorStop(0.55, `rgba(${colors.amethystRgb}, ${g.intensity * 0.4 * flicker})`);
          grad.addColorStop(1, `rgba(${colors.amethystRgb}, 0)`);
        } else {
          grad.addColorStop(0, `rgba(${colors.roomAmberRgb}, ${g.intensity * flicker * boost})`);
          grad.addColorStop(0.55, `rgba(${colors.goldRgb}, ${g.intensity * 0.35 * flicker})`);
          grad.addColorStop(1, `rgba(${colors.goldRgb}, 0)`);
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Dotted golden-amethyst path preview when traveling or hovering a room
      if (!pureViewRef.current) {
        let previewPoints: Point[] | null = null;
        if (pathQueueRef.current.length > 0) {
          previewPoints = [avatarPosRef.current, ...pathQueueRef.current];
        } else if (hoveredRoomRef.current) {
          const hovered = ACADEMY_ROOMS.find((r) => r.id === hoveredRoomRef.current);
          if (hovered) {
            const startWp = findNearestWaypoint(avatarPosRef.current.x, avatarPosRef.current.y);
            const wpPath = findWaypointPath(startWp.id, hovered.waypointId);
            previewPoints = [avatarPosRef.current, ...wpPath.map((wp) => ({ x: wp.x, y: wp.y }))];
          }
        }

        if (previewPoints && previewPoints.length > 1) {
          ctx.save();
          ctx.strokeStyle = `rgba(${colors.goldBrightRgb}, 0.62)`;
          ctx.lineWidth = Math.max(1.5, w * 0.0018);
          ctx.setLineDash([Math.max(4, w * 0.004), Math.max(5, w * 0.0055)]);
          ctx.lineDashOffset = -t * 18;
          ctx.beginPath();
          previewPoints.forEach((pt, idx) => {
            const px = (pt.x / 100) * w;
            const py = (pt.y / 100) * h;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. Footstep lantern sparkles
      sparklesRef.current = sparklesRef.current.filter((sp) => {
        sp.life += dt;
        if (sp.life >= sp.maxLife) return false;
        const progress = sp.life / sp.maxLife;
        const alpha = (1 - progress) * 0.68;
        const sx = (sp.x / 100) * w;
        const sy = (sp.y / 100) * h - progress * (h * 0.012);
        const r = Math.max(1.5, w * 0.002);
        ctx.fillStyle = `rgba(${colors.amethystGlowRgb}, ${alpha})`;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(r), Math.round(r));
        return true;
      });

      // 6. Playable Pang & Black Cat Familiar sprites (hidden in Pure Art View)
      pangBlinkRef.current = updateBlinkCycle(pangBlinkRef.current, dt);
      catBlinkRef.current = updateBlinkCycle(catBlinkRef.current, dt);
      const catStep = updateCatFollow(
        catPosRef.current,
        avatarPosRef.current,
        facingLeftRef.current,
        isWalking,
        dt
      );
      catPosRef.current = catStep.pos;
      catFacingLeftRef.current = catStep.facingLeft;

      if (!pureViewRef.current) {
        const pangActivity = isWalking
          ? 'walking'
          : t < spellCastUntilRef.current
            ? 'spellcasting'
            : 'idle';
        const catActivity =
          t < petUntilRef.current ? 'petted' : catStep.isMoving ? 'walking' : 'idle';

        const pangHeight = Math.max(42, h * 0.088);
        const catHeight = Math.max(22, h * 0.044);

        const drawPang = () =>
          drawPangSprite({
            ctx,
            cx: (avatarPosRef.current.x / 100) * w,
            cy: (avatarPosRef.current.y / 100) * h,
            spriteHeight: pangHeight,
            facingLeft: facingLeftRef.current,
            walkPhase: walkPhaseRef.current,
            activity: pangActivity,
            isBlinking: pangBlinkRef.current.isBlinking,
            time: t,
            reducedMotion: prefersReducedMotion,
          });

        const drawCat = () =>
          drawCatFamiliarSprite({
            ctx,
            cx: (catPosRef.current.x / 100) * w,
            cy: (catPosRef.current.y / 100) * h,
            spriteHeight: catHeight,
            facingLeft: catFacingLeftRef.current,
            walkPhase: walkPhaseRef.current,
            activity: catActivity,
            isBlinking: catBlinkRef.current.isBlinking,
            time: t,
            reducedMotion: prefersReducedMotion,
          });

        if (catPosRef.current.y < avatarPosRef.current.y) {
          drawCat();
          drawPang();
        } else {
          drawPang();
          drawCat();
        }
      }

      // Floating pixel hearts when petting the black cat
      heartsRef.current = heartsRef.current.filter((heart) => {
        heart.life += dt;
        if (heart.life < 0) return true;
        if (heart.life >= heart.maxLife) return false;
        const progress = heart.life / heart.maxLife;
        const alpha = (1 - progress) * 0.92;
        const hx = (heart.x / 100) * w;
        const hy = (heart.y / 100) * h - progress * (h * 0.032);
        const unit = Math.max(1.8, w * 0.002);
        ctx.fillStyle = `rgba(${colors.roseRgb}, ${alpha})`;
        ctx.fillRect(Math.round(hx - unit), Math.round(hy - unit), unit, unit);
        ctx.fillRect(Math.round(hx + unit), Math.round(hy - unit), unit, unit);
        ctx.fillRect(Math.round(hx - unit * 1.5), Math.round(hy), unit * 4, unit);
        ctx.fillRect(Math.round(hx - unit * 0.5), Math.round(hy + unit), unit * 2, unit);
        return true;
      });

      // 7. Drifting Tree of Knowledge fireflies & violet fantasy fairy-dust motes
      const activeFireflyCount = prefersReducedMotion
        ? 14
        : Math.min(fireflies.length, 24 + visitedCountRef.current * 3);
      for (let i = 0; i < activeFireflyCount; i++) {
        const f = fireflies[i];
        const angle = f.angle + t * f.speed;
        const fxPct = f.originX + Math.cos(angle) * f.radiusX;
        const fyPct = f.originY + Math.sin(angle * 0.8 + f.phase) * f.radiusY;
        const fx = (fxPct / 100) * w;
        const fy = (fyPct / 100) * h;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.4 + f.phase));
        const r = f.size * (w / 1280);

        const glowRgb = f.isVioletMote ? colors.amethystGlowRgb : colors.goldBrightRgb;
        const coreRgb = f.isVioletMote ? colors.starlightRgb : colors.roomAmberGlowRgb;
        const fGrad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 4.4);
        fGrad.addColorStop(0, `rgba(${glowRgb}, ${0.85 * pulse})`);
        fGrad.addColorStop(0.5, `rgba(${f.isVioletMote ? colors.amethystRgb : colors.goldRgb}, ${0.28 * pulse})`);
        fGrad.addColorStop(1, `rgba(${colors.goldRgb}, 0)`);
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(fx, fy, r * 4.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${coreRgb}, ${0.95 * pulse})`;
        ctx.fillRect(Math.round(fx - r * 0.5), Math.round(fy - r * 0.5), Math.max(1.5, r), Math.max(1.5, r));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [onArriveAtRoom, onNearbyRoomChange]);

  // Click on the black cat to pet her, or anywhere on the open grounds to walk there
  const handleGroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pureView || activeRoomId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    if (isPointNearCat({ x: clickX, y: clickY }, catPosRef.current, 4.2)) {
      triggerPetAnimation();
      return;
    }

    if (clickY < 14) return;

    const startWp = findNearestWaypoint(avatarPosRef.current.x, avatarPosRef.current.y);
    const endWp = findNearestWaypoint(clickX, clickY);
    const wpPath = findWaypointPath(startWp.id, endWp.id);
    const points = wpPath.map((wp) => ({ x: wp.x, y: wp.y }));
    const clampedX = Math.max(10, Math.min(90, clickX));
    const clampedY = Math.max(20, Math.min(92, clickY));
    if (Math.hypot(clampedX - endWp.x, clampedY - endWp.y) < 12) {
      points.push({ x: clampedX, y: clampedY });
    }
    pathQueueRef.current = points;
    targetRoomOnArrivalRef.current = null;
    setCameraOrigin({ x: clampedX, y: clampedY });
  };

  return (
    <div
      onClick={handleGroundClick}
      className="fixed inset-0 w-screen h-dvh overflow-hidden flex items-center justify-center bg-castle-void select-none cursor-pointer"
      role="application"
      aria-label="Kanlaya Academy interactive isometric pixel-art world map"
    >
      {/* Exact 16:9 viewport-covering stage so hotspots stay pixel-locked across all viewports */}
      <div
        ref={stageRef}
        className="world-cover-stage relative shrink-0 transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: zoomLevel > 1 ? `scale(${zoomLevel})` : 'scale(1)',
          transformOrigin: `${cameraOrigin.x}% ${cameraOrigin.y}%`,
        }}
      >
        {!imageError ? (
          <img
            src={WORLD_MAP_IMAGE}
            alt="Kanlaya Academy handcrafted isometric pixel art architectural dollhouse cutaway on continuous green grassy grounds surrounded by enchanted woodland under a starry night sky"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover pixel-art block pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-castle-surface via-castle-bg to-castle-void flex items-center justify-center">
            <div className="text-center px-6">
              <p className="font-display text-2xl text-starlight">Kanlaya Academy Grounds</p>
              <p className="text-sm text-starlight-muted mt-1">
                Select any architectural wing marker to explore the cutaway rooms.
              </p>
            </div>
          </div>
        )}

        {/* Violet fantasy twilight & moonlit castle atmosphere overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-amethyst/24 via-castle-surface/12 to-castle-void/30 mix-blend-screen"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_52%_48%,transparent_38%,rgba(14,10,24,0.46)_100%)]"
        />

        {/* Live atmospheric & Pang + Black Cat simulation canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />

        {/* Interactive architectural brass-and-amethyst markers for all 6 wings */}
        {!pureView && showMarkers && (
          <div className="absolute inset-0 pointer-events-none">
            {rooms.map((room) => {
              const isVisited = visitedRooms.includes(room.id);
              const isHovered = hoveredRoomId === room.id;
              const isNearby = nearbyRoom?.id === room.id;
              const tooltipBelow = room.mapY < 22;

              return (
                <div
                  key={room.id}
                  style={{ left: `${room.mapX}%`, top: `${room.mapY}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onRequestRoomTravel) {
                        onRequestRoomTravel(room);
                      } else {
                        walkToRoom(room, true);
                      }
                    }}
                    onMouseEnter={() => {
                      setHoveredRoomId(room.id);
                      onHoverRoomChange(room);
                    }}
                    onMouseLeave={() => {
                      setHoveredRoomId((prev) => (prev === room.id ? null : prev));
                      onHoverRoomChange(null);
                    }}
                    onFocus={() => {
                      setHoveredRoomId(room.id);
                      onHoverRoomChange(room);
                    }}
                    onBlur={() => {
                      setHoveredRoomId((prev) => (prev === room.id ? null : prev));
                      onHoverRoomChange(null);
                    }}
                    aria-label={`Walk to and enter ${room.name} (${room.portfolioSection})`}
                    className="group relative flex items-center justify-center w-11 h-11 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-full cursor-pointer"
                  >
                    <span
                      className={`relative flex items-center justify-center w-6 h-6 rotate-45 border transition-transform duration-150 ${
                        isHovered || isNearby
                          ? 'scale-125 bg-gold border-starlight shadow-[0_0_16px_rgba(235,179,84,0.85)]'
                          : isVisited
                            ? 'bg-castle-surface/90 border-gold shadow-[0_0_12px_rgba(157,109,242,0.55)]'
                            : 'bg-castle-bg/85 border-castle-border/75 hover:border-amethyst-glow'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 transition-colors ${
                          isHovered || isNearby
                            ? 'bg-gold-ink'
                            : isVisited
                              ? 'bg-gold'
                              : 'bg-starlight/85'
                        }`}
                      />
                    </span>

                    <span
                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 rounded bg-castle-bg/95 border border-castle-border/35 shadow-xl transition-opacity duration-150 z-30 ${
                        tooltipBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                      } ${isHovered ? 'opacity-100' : 'opacity-0'}`}
                    >
                      <span className="block font-display text-xs font-semibold text-starlight leading-tight">
                        {room.shortName}
                      </span>
                      <span className="block text-[11px] text-starlight-soft leading-tight mt-0.5">
                        {room.portfolioSection}
                        {isVisited ? ' · Explored' : ''}
                      </span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Subtle contextual proximity action when walking near a wing with WASD */}
      {!pureView && nearbyRoom && !activeRoomId && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-lg bg-castle-bg/90 border border-gold/45 shadow-xl backdrop-blur-md">
          <span className="text-xs text-starlight-soft whitespace-nowrap">
            Near <strong className="font-semibold text-starlight">{nearbyRoom.shortName}</strong>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onArriveAtRoom(nearbyRoom.id);
            }}
            className="px-3 py-1 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
          >
            Inspect Room (E)
          </button>
        </div>
      )}
    </div>
  );
};
