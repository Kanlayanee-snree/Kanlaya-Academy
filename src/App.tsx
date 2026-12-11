import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Lock, Unlock } from 'lucide-react';
import {
  AcademyRoom,
  DEFAULT_PORTFOLIO_SNAPSHOT,
  LearningMilestone,
  PortfolioSnapshot,
  RoomId,
} from './data/academyData';
import type { ResumeData } from './data/resumeMockData';
import {
  VisitorProgressState,
  awardRelicInspection,
  createInitialVisitorProgress,
} from './domain/visitorProgression';
import {
  fetchOwnerSession,
  fetchPortfolioSnapshot,
  logoutOwner,
  savePortfolioSnapshot,
  uploadOwnerAsset,
} from './services/portfolioApi';
import { WorldCanvas } from './components/WorldCanvas';
import { RoomInteriorView } from './components/RoomInteriorView';
import { RoomDirectoryOverlay } from './components/RoomDirectoryOverlay';
import { ExplorerJournal } from './components/ExplorerJournal';
import { MagicalLetterIntro } from './components/MagicalLetterIntro';
import { ResumePaperStage } from './components/ResumePaperStage';
import { OwnerLoginModal } from './components/OwnerLoginModal';
import { soundEngine } from './utils/soundEngine';

const STORAGE_VISITED_KEY = 'alderwood_visited_rooms_v2';
const STORAGE_RELICS_KEY = 'alderwood_examined_relics_v2';
const STORAGE_VISITOR_PROGRESS_KEY = 'alderwood_visitor_progress_v1';

type ExperienceStage = 'intro' | 'resume' | 'world';
type OverlayMode = 'none' | 'rooms' | 'journal';

function loadStoredArray<T extends string>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function loadVisitorProgress(): VisitorProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_VISITOR_PROGRESS_KEY);
    if (!raw) return createInitialVisitorProgress();
    return { ...createInitialVisitorProgress(), ...JSON.parse(raw) };
  } catch {
    return createInitialVisitorProgress();
  }
}

const noop = () => {};

export default function App() {
  const [experienceStage, setExperienceStage] = useState<ExperienceStage>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.includes('admin')) {
      return 'world';
    }
    return 'intro';
  });

  const [snapshot, setSnapshot] = useState<PortfolioSnapshot>(DEFAULT_PORTFOLIO_SNAPSHOT);
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [showOwnerLogin, setShowOwnerLogin] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.location.pathname.includes('admin') ||
        new URLSearchParams(window.location.search).has('admin')
      );
    }
    return false;
  });

  const [visitedRooms, setVisitedRooms] = useState<RoomId[]>(() =>
    loadStoredArray<RoomId>(STORAGE_VISITED_KEY, ['tree-of-knowledge'])
  );
  const [examinedRelics, setExaminedRelics] = useState<string[]>(() =>
    loadStoredArray<string>(STORAGE_RELICS_KEY, [])
  );
  const [visitorProgress, setVisitorProgress] = useState<VisitorProgressState>(() =>
    loadVisitorProgress()
  );

  const [activeRoomId, setActiveRoomId] = useState<RoomId | null>(null);
  const [pendingTravelRoomId, setPendingTravelRoomId] = useState<RoomId | null>(null);
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('none');

  const [pureView, setPureView] = useState<boolean>(false);
  const [petCatTrigger, setPetCatTrigger] = useState<number>(0);

  // Hydrate PortfolioSnapshot & Owner Session from Express API
  useEffect(() => {
    void fetchPortfolioSnapshot().then((remote) => {
      if (remote) setSnapshot(remote);
    });
    void fetchOwnerSession().then((ownerOk) => {
      setIsOwner(ownerOk);
      if (ownerOk) setShowOwnerLogin(false);
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VISITED_KEY, JSON.stringify(visitedRooms));
    } catch {
      // Ignore storage quota errors
    }
  }, [visitedRooms]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RELICS_KEY, JSON.stringify(examinedRelics));
    } catch {
      // Ignore storage quota errors
    }
  }, [examinedRelics]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VISITOR_PROGRESS_KEY, JSON.stringify(visitorProgress));
    } catch {
      // Ignore storage quota errors
    }
  }, [visitorProgress]);

  // Global H shortcut for Pure View, P to pet cat, Escape to exit Pure View or overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (experienceStage !== 'world') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key.toLowerCase() === 'h' && !activeRoomId && overlayMode === 'none') {
        e.preventDefault();
        setPureView((v) => !v);
      } else if (e.key.toLowerCase() === 'p' && !activeRoomId && overlayMode === 'none' && !pureView) {
        e.preventDefault();
        setPetCatTrigger((n) => n + 1);
      } else if (e.key === 'Escape') {
        if (showOwnerLogin) {
          setShowOwnerLogin(false);
        } else if (overlayMode !== 'none') {
          setOverlayMode('none');
        } else if (pureView) {
          setPureView(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [experienceStage, activeRoomId, overlayMode, pureView, showOwnerLogin]);

  const handleOpenRoom = useCallback((roomId: RoomId) => {
    setActiveRoomId(roomId);
    setVisitedRooms((prev) => {
      if (prev.includes(roomId)) {
        soundEngine.playChime(523.25, 0.05);
        return prev;
      }
      soundEngine.playDiscoveryChord();
      return [...prev, roomId];
    });
  }, []);

  // Math travel spell challenge is temporarily muted; re-enable via SpellbookBar + generateSolvableSpell when ready.
  const handleRequestRoomTravel = useCallback((room: AcademyRoom) => {
    setOverlayMode('none');
    setPendingTravelRoomId(room.id);
  }, []);

  const handleInspectRelic = useCallback((relicId: string) => {
    setExaminedRelics((prev) => (prev.includes(relicId) ? prev : [...prev, relicId]));
    setVisitorProgress((prev) => awardRelicInspection(prev, relicId).state);
  }, []);

  const handleResetProgress = () => {
    setVisitedRooms(['tree-of-knowledge']);
    setExaminedRelics([]);
    setVisitorProgress(createInitialVisitorProgress());
  };

  const handleClearPendingTravel = useCallback(() => {
    setPendingTravelRoomId(null);
  }, []);

  const persistSnapshot = useCallback(async (next: PortfolioSnapshot) => {
    setSnapshot(next);
    await savePortfolioSnapshot(next);
  }, []);

  const handleSaveResume = useCallback(
    async (nextResume: ResumeData) => {
      await persistSnapshot({ ...snapshot, resume: nextResume });
    },
    [snapshot, persistSnapshot]
  );

  const handleUpdateRoom = useCallback(
    async (nextRoom: AcademyRoom) => {
      const nextRooms = snapshot.rooms.map((r) => (r.id === nextRoom.id ? nextRoom : r));
      await persistSnapshot({ ...snapshot, rooms: nextRooms });
    },
    [snapshot, persistSnapshot]
  );

  const handleAddMilestone = useCallback(
    async (milestone: LearningMilestone) => {
      await persistSnapshot({
        ...snapshot,
        learningMilestones: [milestone, ...snapshot.learningMilestones],
      });
    },
    [snapshot, persistSnapshot]
  );

  const handleUploadAsset = useCallback(async (file: File): Promise<string | null> => {
    const res = await uploadOwnerAsset(file);
    return res.ok && res.url ? res.url : null;
  }, []);

  const activeRoom = activeRoomId
    ? snapshot.rooms.find((r) => r.id === activeRoomId) ?? null
    : null;
  const isWorldInteractive = experienceStage === 'world';

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-castle-void text-starlight">
      {/* Full-Viewport Interactive Isometric Purple Academy World Stage */}
      <WorldCanvas
        rooms={snapshot.rooms}
        visitedRooms={visitedRooms}
        activeRoomId={activeRoomId}
        pendingTravelRoomId={pendingTravelRoomId}
        petCatTrigger={petCatTrigger}
        pureView={pureView || !isWorldInteractive}
        showMarkers={isWorldInteractive}
        zoomLevel={1}
        onArriveAtRoom={handleOpenRoom}
        onRequestRoomTravel={handleRequestRoomTravel}
        onClearPendingTravel={handleClearPendingTravel}
        onHoverRoomChange={noop}
        onNearbyRoomChange={noop}
      />

      {/* Stage 1: Automatic Magical Letter Opening */}
      {experienceStage === 'intro' && (
        <MagicalLetterIntro onComplete={() => setExperienceStage('resume')} />
      )}

      {/* Stage 2: Ornate Framed Paper Resume (with In-World Owner Edit/Upload) */}
      {experienceStage === 'resume' && (
        <ResumePaperStage
          resume={snapshot.resume}
          isOwner={isOwner}
          onSaveResume={handleSaveResume}
          onUploadPdf={handleUploadAsset}
          onEnterWorld={() => setExperienceStage('world')}
          onReplayIntro={() => setExperienceStage('intro')}
        />
      )}

      {/* Stage 3: Full-Screen Game HUD (Unobstructed World Map + Admin Toggle) */}
      {isWorldInteractive && !pureView && !activeRoom && (
        <>
          {isOwner ? (
            <button
              type="button"
              onClick={() => {
                void logoutOwner();
                setIsOwner(false);
              }}
              className="fixed top-4 left-4 sm:left-7 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-bright border border-starlight/35 rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
            >
              <Unlock className="w-3.5 h-3.5 shrink-0" />
              Owner Mode · Exit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowOwnerLogin(true)}
              className="fixed top-4 left-4 sm:left-7 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-starlight-soft hover:text-starlight bg-castle-bg/75 hover:bg-castle-surface border border-castle-border/30 rounded-md backdrop-blur-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setOverlayMode('none');
              setExperienceStage('resume');
            }}
            className="fixed top-4 right-4 sm:right-7 z-30 inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded-md shadow-lg border border-starlight/35 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            Portfolio
          </button>

          <footer className="fixed bottom-0 left-0 right-0 z-20 h-12 px-4 sm:px-7 bg-gradient-to-t from-castle-void/70 via-castle-void/25 to-transparent pointer-events-none flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setOverlayMode('none');
                setActiveRoomId(null);
              }}
              className="pointer-events-auto game-hud-shadow font-harry text-sm sm:text-lg font-bold tracking-wide text-starlight hover:text-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded"
            >
              Kanlaya Academy
            </button>

            <nav
              aria-label="Primary navigation"
              className="pointer-events-auto flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-starlight-soft game-hud-shadow"
            >
              <button
                type="button"
                onClick={() => {
                  setOverlayMode('none');
                  setActiveRoomId(null);
                }}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  overlayMode === 'none' && !activeRoomId
                    ? 'text-starlight border-gold'
                    : 'border-transparent hover:text-starlight'
                }`}
              >
                World Map
              </button>
              <button
                type="button"
                onClick={() => setOverlayMode('rooms')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  overlayMode === 'rooms'
                    ? 'text-starlight border-gold'
                    : 'border-transparent hover:text-starlight'
                }`}
              >
                Rooms
              </button>
              <button
                type="button"
                onClick={() => setOverlayMode('journal')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  overlayMode === 'journal'
                    ? 'text-starlight border-gold'
                    : 'border-transparent hover:text-starlight'
                }`}
              >
                Journal
              </button>
            </nav>
          </footer>
        </>
      )}

      {/* Discreet Exit Pure View control */}
      {isWorldInteractive && pureView && !activeRoom && (
        <button
          type="button"
          onClick={() => setPureView(false)}
          className="fixed top-4 right-4 z-50 px-3.5 py-2 text-xs font-medium text-starlight bg-castle-bg/85 hover:bg-castle-surface border border-castle-border/35 rounded-md backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Exit Pure View (Esc)
        </button>
      )}

      {/* Full-Screen Playable 3D Room Scene (with In-World Owner Editing) */}
      {isWorldInteractive && activeRoom && (
        <RoomInteriorView
          room={activeRoom}
          rooms={snapshot.rooms}
          profile={snapshot.profile}
          examinedRelics={examinedRelics}
          isOwner={isOwner}
          learningMilestones={snapshot.learningMilestones}
          onInspectRelic={handleInspectRelic}
          onNavigateRoom={handleOpenRoom}
          onUpdateRoom={handleUpdateRoom}
          onAddMilestone={handleAddMilestone}
          onUploadImage={handleUploadAsset}
          onClose={() => setActiveRoomId(null)}
        />
      )}

      {/* Rooms Directory Overlay */}
      {isWorldInteractive && overlayMode === 'rooms' && (
        <RoomDirectoryOverlay
          rooms={snapshot.rooms}
          visitedRooms={visitedRooms}
          examinedRelics={examinedRelics}
          onSelectRoom={(roomId) => handleOpenRoom(roomId)}
          onWalkToRoom={(roomId) => {
            const target = snapshot.rooms.find((r) => r.id === roomId);
            if (target) handleRequestRoomTravel(target);
          }}
          onClose={() => setOverlayMode('none')}
        />
      )}

      {/* Visitor Inventory & Discovery Journal */}
      {isWorldInteractive && overlayMode === 'journal' && (
        <ExplorerJournal
          rooms={snapshot.rooms}
          visitedRooms={visitedRooms}
          examinedRelics={examinedRelics}
          visitorProgress={visitorProgress}
          onResetProgress={handleResetProgress}
          onVisitRoom={(roomId) => {
            const target = snapshot.rooms.find((r) => r.id === roomId);
            if (target) handleRequestRoomTravel(target);
          }}
          onClose={() => setOverlayMode('none')}
        />
      )}

      {/* Owner Passcode Modal */}
      {showOwnerLogin && (
        <OwnerLoginModal
          onSuccess={() => {
            setIsOwner(true);
            setShowOwnerLogin(false);
          }}
          onClose={() => setShowOwnerLogin(false)}
        />
      )}
    </div>
  );
}
