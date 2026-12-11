import React from 'react';
import { Award, RotateCcw, Sparkles, X } from 'lucide-react';
import { ACADEMY_ROOMS, AcademyRoom, RoomId } from '../data/academyData';
import type { VisitorProgressState } from '../domain/visitorProgression';

interface ExplorerJournalProps {
  rooms?: AcademyRoom[];
  visitedRooms: RoomId[];
  examinedRelics: string[];
  visitorProgress: VisitorProgressState;
  onResetProgress: () => void;
  onVisitRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

export const ExplorerJournal: React.FC<ExplorerJournalProps> = ({
  rooms = ACADEMY_ROOMS,
  visitedRooms,
  examinedRelics,
  visitorProgress,
  onResetProgress,
  onVisitRoom,
  onClose,
}) => {
  const totalRelics = rooms.reduce((sum, r) => sum + r.relics.length, 0);
  const pct = Math.round((visitedRooms.length / Math.max(1, rooms.length)) * 100);

  return (
    <div
      className="fixed inset-0 z-40 bg-castle-void/88 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Explorer Inventory and Discovery Journal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden rounded-lg bg-castle-bg border border-castle-border/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-castle-border/15 bg-castle-void/70 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-starlight-muted">Visitor Rewards &amp; Discovery Log</p>
            <h2 className="font-display text-2xl font-semibold text-starlight mt-0.5">
              Explorer’s Inventory &amp; Journal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal"
            className="p-2 text-starlight-soft hover:text-starlight hover:bg-castle-surface rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Explorer Stardust & Badges */}
          <div className="p-5 rounded-md bg-castle-surface border border-castle-border/20 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold-bright" />
                <h3 className="font-display text-xl font-semibold text-starlight">
                  {visitorProgress.stardust} Explorer Stardust
                </h3>
              </div>
              <p className="text-xs font-mono-tabular text-gold">
                {visitedRooms.length} / {rooms.length} Rooms · {examinedRelics.length} / {totalRelics} Relics
              </p>
            </div>

            <div className="h-2 w-full rounded-full bg-castle-void overflow-hidden border border-castle-border/15">
              <div
                className="h-full bg-gold transition-all duration-300"
                style={{ width: `${Math.max(5, pct)}%` }}
              />
            </div>

            {visitorProgress.badges.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {visitorProgress.badges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-castle-void border border-gold/45 text-xs text-gold-bright"
                  >
                    <Award className="w-3.5 h-3.5" />
                    {badge}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-starlight-muted">
                Solve travel spells and inspect zones inside rooms to earn Stardust and Explorer Badges.
              </p>
            )}
          </div>

          {/* Room Checklist */}
          <div className="divide-y divide-castle-border/15 border-t border-b border-castle-border/15">
            {rooms.map((room) => {
              const visited = visitedRooms.includes(room.id);
              const inspected = room.relics.filter((r) => examinedRelics.includes(r.id)).length;
              return (
                <div key={room.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono-tabular text-starlight-muted">
                        0{room.order}
                      </span>
                      <p className="text-sm font-medium text-starlight truncate">{room.name}</p>
                    </div>
                    <p className="text-xs text-starlight-muted mt-0.5 truncate">
                      {room.portfolioSection} ·{' '}
                      <span className="font-mono-tabular">
                        {inspected}/{room.relics.length} relics
                      </span>
                      {visited ? ' · Explored' : ' · Unexplored'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onVisitRoom(room.id);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-starlight-soft bg-castle-surface hover:bg-castle-elevated border border-castle-border/25 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    {visited ? 'Revisit' : 'Cast Spell'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-starlight-muted">
              Visitor exploration progress is saved locally in your browser.
            </p>
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-starlight-soft hover:text-starlight border border-castle-border/25 rounded transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Visitor Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
