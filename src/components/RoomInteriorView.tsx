import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Expand,
  Mail,
  Minimize2,
  Pencil,
  Plus,
  Save,
  Sprout,
  Upload,
  X,
  ZoomOut,
} from 'lucide-react';
import {
  ACADEMY_ROOMS,
  AcademyRoom,
  GrowthStage,
  LearningMilestone,
  PortfolioProfile,
  RoomId,
  RoomRelic,
} from '../data/academyData';
import {
  BlinkState,
  WorldPoint,
  createBlinkState,
  getRoomCompanionActivity,
  updateBlinkCycle,
  updateCatFollow,
} from '../domain/characterState';
import {
  computeRoomCameraTransform,
  computeZoneStandPosition,
  findNearestRelic,
  getRoomSpawnPosition,
  getRoomWalkBounds,
  stepRoomAvatar,
} from '../domain/roomExploration';
import {
  drawCatFamiliarSprite,
  drawPangSprite,
  isPointNearCat,
} from '../rendering/characterRenderer';
import { drawZoneEffect } from '../rendering/zoneEffects';
import { getThemeCanvasColors } from '../theme/tokens';
import { soundEngine } from '../utils/soundEngine';
import { CompanionCorner } from './CompanionCorner';

interface RoomInteriorViewProps {
  room: AcademyRoom;
  rooms?: AcademyRoom[];
  profile: PortfolioProfile;
  examinedRelics: string[];
  isOwner?: boolean;
  learningMilestones?: LearningMilestone[];
  onInspectRelic: (relicId: string) => void;
  onNavigateRoom: (roomId: RoomId) => void;
  onUpdateRoom?: (nextRoom: AcademyRoom) => Promise<void>;
  onAddMilestone?: (milestone: LearningMilestone) => Promise<void>;
  onUploadImage?: (file: File) => Promise<string | null>;
  onClose: () => void;
}

interface DustMote {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
}

interface HeartParticle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

const STAGE_LABEL: Record<GrowthStage, string> = {
  seed: 'Seed',
  sprout: 'Sprout',
  flower: 'Flowering',
  fruit: 'Fruit',
  'gold-fruit': 'Golden Milestone',
};

export const RoomInteriorView: React.FC<RoomInteriorViewProps> = ({
  room,
  rooms = ACADEMY_ROOMS,
  profile,
  examinedRelics,
  isOwner = false,
  learningMilestones = [],
  onInspectRelic,
  onNavigateRoom,
  onUpdateRoom,
  onAddMilestone,
  onUploadImage,
  onClose,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedRelicId, setSelectedRelicId] = useState<string | null>(null);
  const [fullWingView, setFullWingView] = useState<boolean>(room.interiorFocus === 'center');
  const [imageError, setImageError] = useState<boolean>(false);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [nearbyRelic, setNearbyRelic] = useState<RoomRelic | null>(null);

  // Owner In-World Editing State
  const [editingZone, setEditingZone] = useState<boolean>(false);
  const [zoneDraft, setZoneDraft] = useState<RoomRelic | null>(null);
  const [addingMilestone, setAddingMilestone] = useState<boolean>(false);
  const [msTitle, setMsTitle] = useState('');
  const [msCategory, setMsCategory] = useState('Software Engineering');
  const [msStage, setMsStage] = useState<GrowthStage>('sprout');
  const [msNote, setMsNote] = useState('');
  const [ownerStatus, setOwnerStatus] = useState<string | null>(null);

  const spawn = getRoomSpawnPosition(room);
  const pangPosRef = useRef<WorldPoint>(spawn);
  const catPosRef = useRef<WorldPoint>({ x: spawn.x - 3.5, y: spawn.y + 1.4 });
  const targetPosRef = useRef<WorldPoint | null>(null);
  const facingLeftRef = useRef<boolean>(false);
  const catFacingLeftRef = useRef<boolean>(false);
  const walkPhaseRef = useRef<number>(0);
  const pangBlinkRef = useRef<BlinkState>(createBlinkState(3.1));
  const catBlinkRef = useRef<BlinkState>(createBlinkState(2.5));
  const petUntilRef = useRef<number>(0);
  const heartsRef = useRef<HeartParticle[]>([]);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const fullWingRef = useRef<boolean>(fullWingView);
  const nearbyRelicRef = useRef<string | null>(null);
  const spellCastUntilRef = useRef<number>(0);
  const zoneActivatedAtRef = useRef<number>(0);
  const activeRelicRef = useRef<RoomRelic | null>(null);

  const activeRelic: RoomRelic | undefined = selectedRelicId
    ? room.relics.find((r) => r.id === selectedRelicId)
    : undefined;

  useEffect(() => {
    activeRelicRef.current = activeRelic ?? null;
  }, [activeRelic]);

  useEffect(() => {
    fullWingRef.current = fullWingView;
  }, [fullWingView]);

  // Reset exploration state when switching rooms
  useEffect(() => {
    const nextSpawn = getRoomSpawnPosition(room);
    pangPosRef.current = nextSpawn;
    catPosRef.current = { x: nextSpawn.x - 3.5, y: nextSpawn.y + 1.4 };
    targetPosRef.current = null;
    spellCastUntilRef.current = 0;
    zoneActivatedAtRef.current = 0;
    setSelectedRelicId(null);
    setFullWingView(room.interiorFocus === 'center');
    setImageError(false);
    setCopiedEmail(false);
    setNearbyRelic(null);
    nearbyRelicRef.current = null;
    setEditingZone(false);
    setZoneDraft(null);
    setAddingMilestone(false);
    setOwnerStatus(null);
  }, [room]);

  const focusRelicZone = useCallback(
    (relic: RoomRelic) => {
      setSelectedRelicId(relic.id);
      setEditingZone(false);
      setZoneDraft(null);
      onInspectRelic(relic.id);
      soundEngine.playRelicInspect();
    },
    [onInspectRelic]
  );

  const handleSelectRelic = useCallback(
    (relic: RoomRelic) => {
      const bounds = getRoomWalkBounds(room, fullWingRef.current);
      const stand = computeZoneStandPosition(relic, bounds);
      targetPosRef.current = stand.pos;
      facingLeftRef.current = stand.facingLeft;
      const nowSec = performance.now() / 1000;
      zoneActivatedAtRef.current = nowSec;
      spellCastUntilRef.current = nowSec + 1.25;
      soundEngine.playSpellCast();
      focusRelicZone(relic);
    },
    [room, focusRelicZone]
  );

  const handleZoomOut = useCallback(() => {
    setSelectedRelicId(null);
    setEditingZone(false);
    setZoneDraft(null);
    zoneActivatedAtRef.current = 0;
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const idx = rooms.findIndex((r) => r.id === room.id);
    const prevRoom = rooms[(idx - 1 + rooms.length) % rooms.length];
    const nextRoom = rooms[(idx + 1) % rooms.length];

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (selectedRelicId) {
          handleZoomOut();
        } else {
          onClose();
        }
      } else if (e.key === '[' && prevRoom) {
        e.preventDefault();
        onNavigateRoom(prevRoom.id);
      } else if (e.key === ']' && nextRoom) {
        e.preventDefault();
        onNavigateRoom(nextRoom.id);
      } else if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        keysPressedRef.current.add(key);
        targetPosRef.current = null;
      } else if ((key === 'e' || key === 'enter') && nearbyRelicRef.current) {
        const match = room.relics.find((r) => r.id === nearbyRelicRef.current);
        if (match) {
          e.preventDefault();
          handleSelectRelic(match);
        }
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
  }, [room, rooms, selectedRelicId, handleZoomOut, handleSelectRelic, onClose, onNavigateRoom]);

  // Room interior 60fps Canvas loop (Pang + Black Cat + Warm Candlelight + Dust)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getThemeCanvasColors();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const motes: DustMote[] = Array.from({ length: 28 }, () => ({
      x: 10 + Math.random() * 80,
      y: 22 + Math.random() * 64,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
      size: 1.2 + Math.random() * 1.4,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const syncSize = () => {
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

    syncSize();
    const resizeObserver = new ResizeObserver(syncSize);
    if (stageRef.current) {
      resizeObserver.observe(stageRef.current);
    }

    const roomBehavior = getRoomCompanionActivity(room.id);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bounds = getRoomWalkBounds(room, fullWingRef.current);
      const step = stepRoomAvatar(
        pangPosRef.current,
        targetPosRef.current,
        keysPressedRef.current,
        bounds,
        dt
      );
      pangPosRef.current = step.pos;
      if (step.isWalking) {
        facingLeftRef.current = step.facingLeft;
        walkPhaseRef.current += dt * 7.5;
      }
      if (step.arrived) {
        targetPosRef.current = null;
        if (activeRelicRef.current) {
          facingLeftRef.current = activeRelicRef.current.x < pangPosRef.current.x;
        }
      }

      const near = findNearestRelic(pangPosRef.current, room.relics, 13);
      const nextNearId = near ? near.id : null;
      if (nextNearId !== nearbyRelicRef.current) {
        nearbyRelicRef.current = nextNearId;
        setNearbyRelic(near);
      }

      if (!prefersReducedMotion) {
        for (const m of motes) {
          const alpha = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(t * m.speed + m.phase));
          const mx = ((m.x + Math.sin(t * 0.4 + m.phase) * 1.2) / 100) * w;
          const my = ((m.y + Math.cos(t * 0.35 + m.phase) * 1.4) / 100) * h;
          ctx.fillStyle = `rgba(${colors.roomAmberGlowRgb}, ${alpha})`;
          ctx.fillRect(Math.round(mx), Math.round(my), m.size, m.size);
        }
      }

      const pangHeight = Math.max(54, h * 0.11);
      const catHeight = Math.max(28, h * 0.054);

      if (activeRelicRef.current) {
        const pangPxX = (pangPosRef.current.x / 100) * w;
        const pangPxY = (pangPosRef.current.y / 100) * h;
        drawZoneEffect({
          ctx,
          x: (activeRelicRef.current.x / 100) * w,
          y: (activeRelicRef.current.y / 100) * h,
          scaleRef: h,
          effectType: activeRelicRef.current.effectType ?? 'book-glow',
          time: t,
          reducedMotion: prefersReducedMotion,
          activationAge:
            zoneActivatedAtRef.current > 0 ? Math.max(0, t - zoneActivatedAtRef.current) : undefined,
          casterPos: {
            x: pangPxX + (facingLeftRef.current ? -pangHeight * 0.22 : pangHeight * 0.22),
            y: pangPxY - pangHeight * 0.48,
          },
        });
      }

      pangBlinkRef.current = updateBlinkCycle(pangBlinkRef.current, dt);
      catBlinkRef.current = updateBlinkCycle(catBlinkRef.current, dt);
      const catStep = updateCatFollow(
        catPosRef.current,
        pangPosRef.current,
        facingLeftRef.current,
        step.isWalking,
        dt
      );
      catPosRef.current = catStep.pos;
      catFacingLeftRef.current = catStep.facingLeft;

      const pangActivity = step.isWalking
        ? 'walking'
        : t < spellCastUntilRef.current
          ? 'spellcasting'
          : roomBehavior.pangActivity;
      const isPetted = t < petUntilRef.current;
      const catActivity = isPetted
        ? 'petted'
        : catStep.isMoving
          ? 'walking'
          : roomBehavior.catActivity;

      const drawPang = () =>
        drawPangSprite({
          ctx,
          cx: (pangPosRef.current.x / 100) * w,
          cy: (pangPosRef.current.y / 100) * h,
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

      if (catPosRef.current.y < pangPosRef.current.y) {
        drawCat();
        drawPang();
      } else {
        drawPang();
        drawCat();
      }

      heartsRef.current = heartsRef.current.filter((heart) => {
        heart.life += dt;
        if (heart.life < 0) return true;
        if (heart.life >= heart.maxLife) return false;
        const progress = heart.life / heart.maxLife;
        const alpha = (1 - progress) * 0.92;
        const hx = (heart.x / 100) * w;
        const hy = (heart.y / 100) * h - progress * (h * 0.032);
        const unit = Math.max(2, w * 0.0022);
        ctx.fillStyle = `rgba(${colors.roseRgb}, ${alpha})`;
        ctx.fillRect(Math.round(hx - unit), Math.round(hy - unit), unit, unit);
        ctx.fillRect(Math.round(hx + unit), Math.round(hy - unit), unit, unit);
        ctx.fillRect(Math.round(hx - unit * 1.5), Math.round(hy), unit * 4, unit);
        ctx.fillRect(Math.round(hx - unit * 0.5), Math.round(hy + unit), unit * 2, unit);
        return true;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [room]);

  const camera = computeRoomCameraTransform(room, activeRelic ?? null, fullWingView);
  const roomIdx = rooms.findIndex((r) => r.id === room.id);
  const prevRoom = rooms[(roomIdx - 1 + rooms.length) % rooms.length];
  const nextRoom = rooms[(roomIdx + 1) % rooms.length];

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    if (isPointNearCat({ x: clickX, y: clickY }, catPosRef.current, 4.5)) {
      const nowSec = performance.now() / 1000;
      petUntilRef.current = nowSec + 1.65;
      for (let i = 0; i < 4; i++) {
        heartsRef.current.push({
          x: catPosRef.current.x + (Math.random() - 0.5) * 2.2,
          y: catPosRef.current.y - 1.8 - Math.random() * 1.1,
          life: -i * 0.12,
          maxLife: 1.15,
        });
      }
      soundEngine.playCatPurr();
      return;
    }

    if (activeRelic) {
      handleZoomOut();
    }

    const bounds = getRoomWalkBounds(room, fullWingView);
    targetPosRef.current = {
      x: Math.max(bounds.minX, Math.min(bounds.maxX, clickX)),
      y: Math.max(bounds.minY, Math.min(bounds.maxY, clickY)),
    };
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      soundEngine.playChime(659.25, 0.05);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleStartEditZone = () => {
    if (!activeRelic) return;
    setZoneDraft({ ...activeRelic, details: [...activeRelic.details], craftTags: [...activeRelic.craftTags] });
    setEditingZone(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneDraft || !onUpdateRoom) return;
    const nextRelics = room.relics.map((r) => (r.id === zoneDraft.id ? zoneDraft : r));
    await onUpdateRoom({ ...room, relics: nextRelics });
    setEditingZone(false);
    setOwnerStatus('Saved zone changes.');
    window.setTimeout(() => setOwnerStatus(null), 2500);
  };

  const handleZoneImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadImage || !zoneDraft) return;
    setOwnerStatus('Uploading image…');
    const url = await onUploadImage(file);
    if (!url) {
      setOwnerStatus('Image upload failed.');
      return;
    }
    setZoneDraft({ ...zoneDraft, imageUrl: url });
    setOwnerStatus('Image uploaded! Click Save Zone to persist.');
  };

  const handleAddZone = async () => {
    if (!onUpdateRoom) return;
    const newRelic: RoomRelic = {
      id: `${room.id}-zone-${Date.now()}`,
      title: 'New Discovery Zone',
      subtitle: 'Editable Owner Entry',
      period: '2026',
      category: 'Personal',
      x: 50,
      y: 64,
      summary: 'Click Edit Zone in Owner Mode to customize this entry.',
      details: ['Add verified achievements, notes, or links here.'],
      craftTags: ['Owner Added'],
    };
    await onUpdateRoom({ ...room, relics: [...room.relics, newRelic] });
    focusRelicZone(newRelic);
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim() || !onAddMilestone) return;
    await onAddMilestone({
      id: `lm-${Date.now()}`,
      title: msTitle.trim(),
      category: msCategory.trim() || 'Software Engineering',
      stage: msStage,
      date: new Date().toISOString().slice(0, 10),
      note: msNote.trim(),
    });
    setMsTitle('');
    setMsNote('');
    setAddingMilestone(false);
    setOwnerStatus('Planted new learning milestone on the Tree of Knowledge!');
    window.setTimeout(() => setOwnerStatus(null), 3000);
  };

  const showContactActions = activeRelic?.id === 'astro-charts';

  return (
    <div
      className="fixed inset-0 z-40 w-screen h-dvh overflow-hidden bg-room-void text-room-text select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${room.name} interactive room scene`}
    >
      {/* Full-Screen Zoomable 3D Isometric Room Stage */}
      <div
        onClick={handleStageClick}
        className="absolute inset-0 flex items-center justify-center cursor-pointer overflow-hidden"
      >
        <div
          ref={stageRef}
          data-testid="room-camera-stage"
          className="world-cover-stage relative shrink-0 transition-transform duration-700 ease-out will-change-transform"
          style={{
            transform: camera.transform,
            transformOrigin: camera.transformOrigin,
          }}
        >
          {!imageError ? (
            <img
              src={room.interiorImage}
              alt={`${room.name} handcrafted isometric 3D cutaway interior`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover pixel-art block pointer-events-none"
              draggable={false}
            />
          ) : (
            <div className="w-full h-full bg-room-bg flex items-center justify-center p-6 text-center">
              <p className="font-display text-2xl text-room-text">{room.name}</p>
            </div>
          )}

          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
              activeRelic
                ? 'bg-[radial-gradient(circle_at_50%_46%,transparent_30%,rgba(14,10,24,0.68)_100%)]'
                : 'bg-[radial-gradient(circle_at_50%_46%,transparent_42%,rgba(20,14,10,0.52)_100%)]'
            }`}
          />

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          />

          {/* Clickable Zone Hotspots Inside the Room */}
          {room.relics.map((relic, idx) => {
            const isSelected = relic.id === activeRelic?.id;
            const isExamined = examinedRelics.includes(relic.id);
            const isNearby = nearbyRelic?.id === relic.id;
            return (
              <button
                key={relic.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectRelic(relic);
                }}
                style={{ left: `${relic.x}%`, top: `${relic.y}%` }}
                aria-label={`Inspect ${relic.title}`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-room-amber rounded-full z-10 transition-all duration-200 ${
                  isSelected
                    ? 'opacity-0 pointer-events-none scale-75'
                    : activeRelic
                      ? 'opacity-65 hover:opacity-100 cursor-pointer'
                      : 'cursor-pointer'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-7 h-7 rounded-full border text-xs font-mono-tabular font-semibold transition-transform duration-150 ${
                    isSelected
                      ? 'scale-125 bg-room-amber text-room-void border-room-amber-glow shadow-[0_0_18px_rgba(238,178,82,0.85)]'
                      : isNearby
                        ? 'scale-115 bg-room-elevated text-room-amber-glow border-room-amber'
                        : isExamined
                          ? 'bg-room-surface/90 text-room-amber border-room-amber/80 hover:scale-110'
                          : 'bg-room-void/90 text-room-text border-room-border/80 hover:border-room-amber hover:scale-110'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transparent Floating Top Room HUD */}
      <header className="fixed top-0 left-0 right-0 z-30 px-4 sm:px-7 py-3.5 bg-gradient-to-b from-room-void/80 via-room-void/35 to-transparent pointer-events-none flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-room-text bg-room-bg/80 hover:bg-room-surface border border-room-border/30 rounded-md backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Map
          </button>

          <div className="min-w-0 game-hud-shadow">
            <p className="text-[11px] text-room-soft truncate">
              Chamber 0{room.order} · {room.wingLabel} · {room.portfolioSection}
            </p>
            <h2 className="font-display text-lg sm:text-2xl font-semibold text-room-text leading-tight truncate">
              {room.name}
            </h2>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 shrink-0">
          {isOwner && (
            <button
              type="button"
              onClick={handleAddZone}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Zone
            </button>
          )}

          {isOwner && room.id === 'tree-of-knowledge' && (
            <button
              type="button"
              onClick={() => setAddingMilestone((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-starlight bg-cta-violet hover:bg-cta-violet-hover rounded-md cursor-pointer"
            >
              <Sprout className="w-3.5 h-3.5" />
              + Milestone
            </button>
          )}

          {activeRelic && (
            <button
              type="button"
              onClick={handleZoomOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-text"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              Zoom Out
            </button>
          )}

          {room.interiorFocus !== 'center' && (
            <button
              type="button"
              onClick={() => {
                setSelectedRelicId(null);
                setFullWingView((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-room-soft bg-room-bg/80 hover:bg-room-surface border border-room-border/25 rounded-md backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fullWingView ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Focus Chamber
                </>
              ) : (
                <>
                  <Expand className="w-3.5 h-3.5" />
                  Full Wing Cutaway
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => prevRoom && onNavigateRoom(prevRoom.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-room-soft bg-room-bg/80 hover:bg-room-surface border border-room-border/25 rounded-md backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{prevRoom?.shortName}</span>
          </button>

          <button
            type="button"
            onClick={() => nextRoom && onNavigateRoom(nextRoom.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-room-soft bg-room-bg/80 hover:bg-room-surface border border-room-border/25 rounded-md backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{nextRoom?.shortName}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Owner Status Toast */}
      {ownerStatus && (
        <p className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full text-xs font-medium text-room-void bg-room-amber shadow-lg">
          {ownerStatus}
        </p>
      )}

      {/* Floating Add Milestone Form (Room 01 Owner Mode) */}
      {addingMilestone && isOwner && room.id === 'tree-of-knowledge' && (
        <form
          onSubmit={handleCreateMilestone}
          className="fixed top-16 right-4 sm:right-6 z-40 w-[min(360px,calc(100vw-2rem))] rounded-xl bg-room-bg/95 backdrop-blur-md border border-room-amber/40 shadow-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-room-amber">
              Plant New Learning Milestone
            </p>
            <button
              type="button"
              onClick={() => setAddingMilestone(false)}
              aria-label="Close milestone form"
              className="p-1 text-room-muted hover:text-room-text cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={msTitle}
            onChange={(e) => setMsTitle(e.target.value)}
            placeholder="Lesson / Milestone title"
            required
            className="w-full px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={msCategory}
              onChange={(e) => setMsCategory(e.target.value)}
              placeholder="Category (AI, SE, BA, PM)"
              className="px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
            />
            <select
              value={msStage}
              onChange={(e) => setMsStage(e.target.value as GrowthStage)}
              className="px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
            >
              <option value="seed">Seed</option>
              <option value="sprout">Sprout</option>
              <option value="flower">Flowering</option>
              <option value="fruit">Fruit</option>
              <option value="gold-fruit">Golden Milestone</option>
            </select>
          </div>
          <input
            type="text"
            value={msNote}
            onChange={(e) => setMsNote(e.target.value)}
            placeholder="Short reflection or evidence note"
            className="w-full px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
          />
          <button
            type="submit"
            className="w-full px-3.5 py-1.5 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded cursor-pointer"
          >
            Plant Milestone
          </button>
        </form>
      )}

      {/* Proximity prompt when walking near a zone with WASD */}
      {nearbyRelic && !activeRelic && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-lg bg-room-bg/92 border border-room-amber/45 shadow-xl backdrop-blur-md">
          <span className="text-xs text-room-soft whitespace-nowrap">
            Near <strong className="font-semibold text-room-text">{nearbyRelic.title}</strong>
          </span>
          <button
            type="button"
            onClick={() => handleSelectRelic(nearbyRelic)}
            className="px-3 py-1 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Zone (E)
          </button>
        </div>
      )}

      {/* Mode A: Exploration Mode — Slim Translucent Pills (Unobstructed 3D Room) */}
      {!activeRelic ? (
        <div className="fixed bottom-3 left-3 right-3 z-30 pointer-events-none flex flex-wrap items-center justify-center sm:justify-between gap-2 px-1 sm:px-4">
          <div className="pointer-events-auto">
            <CompanionCorner room={room} minimal />
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto max-w-full px-2.5 py-1.5 rounded-full bg-room-void/78 backdrop-blur-md border border-room-border/25 shadow-lg">
            {room.relics.map((relic, idx) => {
              const isExamined = examinedRelics.includes(relic.id);
              return (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => handleSelectRelic(relic)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border border-room-border/20 bg-room-surface/85 text-room-soft hover:border-room-amber/60 hover:text-room-text transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
                >
                  <span className="font-mono-tabular text-room-amber">0{idx + 1}</span>
                  <span>{relic.title}</span>
                  {isExamined && <Check className="w-3 h-3 text-room-amber" />}
                </button>
              );
            })}
            <span className="px-1.5 text-[11px] font-mono-tabular text-room-muted whitespace-nowrap">
              {room.relics.filter((r) => examinedRelics.includes(r.id)).length}/{room.relics.length}
            </span>
          </div>
        </div>
      ) : (
        /* Mode B: Zoomed Zone Mode — Smart-Side Floating Dossier Card (Opposite Side of Prop) */
        <aside
          data-testid="zone-dossier-card"
          aria-label={`${activeRelic.title} details`}
          className={`fixed z-30 bottom-3 left-3 right-3 max-h-[42dvh] sm:max-h-[calc(100dvh-5.5rem)] sm:top-16 sm:bottom-5 sm:w-[min(370px,34vw)] flex flex-col rounded-xl bg-room-bg/92 backdrop-blur-md border border-room-amber/35 shadow-2xl overflow-hidden ${
            activeRelic.x < 50 ? 'sm:left-auto sm:right-5' : 'sm:right-auto sm:left-5'
          }`}
        >
          {/* Compact Zone Switcher Strip */}
          <div className="px-3 py-2 border-b border-room-border/15 flex items-center justify-between gap-2 bg-room-void/65 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto">
              {room.relics.map((relic, idx) => {
                const isSelected = relic.id === activeRelic.id;
                const isExamined = examinedRelics.includes(relic.id);
                return (
                  <button
                    key={relic.id}
                    type="button"
                    title={relic.title}
                    onClick={() => handleSelectRelic(relic)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber ${
                      isSelected
                        ? 'bg-room-amber text-room-void border-room-amber-glow font-semibold'
                        : 'bg-room-surface/85 text-room-soft border-room-border/20 hover:border-room-amber/60'
                    }`}
                  >
                    <span className="font-mono-tabular">0{idx + 1}</span>
                    {isExamined && !isSelected && <Check className="w-3 h-3 text-room-amber" />}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-mono-tabular text-room-muted whitespace-nowrap">
              {room.relics.filter((r) => examinedRelics.includes(r.id)).length}/{room.relics.length}
            </span>
          </div>

          {/* Scrollable Dossier Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {editingZone && zoneDraft ? (
              <form onSubmit={handleSaveZone} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-room-amber">
                    Editing Zone (Owner Mode)
                  </p>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-room-text bg-room-elevated border border-room-border/30 rounded cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    Upload Image
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleZoneImageUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  value={zoneDraft.title}
                  onChange={(e) => setZoneDraft({ ...zoneDraft, title: e.target.value })}
                  placeholder="Zone Title"
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={zoneDraft.subtitle}
                    onChange={(e) => setZoneDraft({ ...zoneDraft, subtitle: e.target.value })}
                    placeholder="Subtitle"
                    className="px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
                  />
                  <input
                    type="text"
                    value={zoneDraft.period}
                    onChange={(e) => setZoneDraft({ ...zoneDraft, period: e.target.value })}
                    placeholder="Period"
                    className="px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
                  />
                </div>
                <textarea
                  rows={2}
                  value={zoneDraft.summary}
                  onChange={(e) => setZoneDraft({ ...zoneDraft, summary: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
                />
                <textarea
                  rows={3}
                  value={zoneDraft.details.join('\n')}
                  onChange={(e) =>
                    setZoneDraft({
                      ...zoneDraft,
                      details: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                    })
                  }
                  placeholder="One bullet point per line"
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-room-void border border-room-border/25 text-room-text"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingZone(false)}
                    className="px-3 py-1.5 text-xs text-room-muted hover:text-room-text cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Zone
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-room-muted">
                    <span>{activeRelic.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{activeRelic.period}</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-room-text leading-snug">
                    {activeRelic.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-room-amber">
                    {activeRelic.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isOwner && (
                    <button
                      type="button"
                      onClick={handleStartEditZone}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded-md cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit Zone
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-room-soft bg-room-surface hover:bg-room-elevated border border-room-border/25 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ZoomOut className="w-3 h-3" />
                    Keep Walking
                  </button>
                </div>

                {activeRelic.imageUrl && (
                  <img
                    src={activeRelic.imageUrl}
                    alt={activeRelic.title}
                    className="max-h-36 rounded border border-room-border/25 object-contain bg-room-void"
                  />
                )}

                <p className="text-xs sm:text-sm text-room-soft leading-relaxed">
                  {activeRelic.summary}
                </p>

                {activeRelic.metrics && (
                  <div className="py-1.5 px-2.5 rounded bg-room-surface border border-room-border/20">
                    <p className="text-xs font-mono-tabular text-room-amber-glow">
                      {activeRelic.metrics}
                    </p>
                  </div>
                )}

                <ul className="space-y-1.5 border-t border-room-border/15 pt-2.5">
                  {activeRelic.details.map((line, i) => (
                    <li key={i} className="text-xs sm:text-sm text-room-soft leading-relaxed flex gap-2">
                      <span className="text-room-amber mt-0.5 shrink-0" aria-hidden="true">
                        —
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {room.id === 'tree-of-knowledge' && learningMilestones.length > 0 && (
                  <div className="pt-2.5 border-t border-room-border/15 space-y-2">
                    <p className="text-xs font-semibold text-room-amber">
                      Living Tree Milestones ({learningMilestones.length})
                    </p>
                    <div className="space-y-1.5">
                      {learningMilestones.map((m) => (
                        <div
                          key={m.id}
                          className="p-2 rounded bg-room-surface/80 border border-room-border/15 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <strong className="text-room-text">{m.title}</strong>
                            <span className="text-[10px] font-mono-tabular text-room-amber shrink-0">
                              {STAGE_LABEL[m.stage]}
                            </span>
                          </div>
                          <p className="text-room-muted mt-0.5">{m.category} · {m.date}</p>
                          {m.note && <p className="text-room-soft mt-1">{m.note}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-xs text-room-muted pt-2 border-t border-room-border/15">
                  {activeRelic.craftTags.join(' · ')}
                </p>

                {showContactActions && (
                  <div className="pt-2.5 border-t border-room-border/15 flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${profile.email}?subject=Hello%20from%20Kanlaya%20Academy`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-room-void bg-room-amber hover:bg-room-amber-glow rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Send Email
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-room-soft bg-room-surface hover:bg-room-elevated border border-room-border/25 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-room-amber" />
                          Copied {profile.email}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy {profile.email}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
