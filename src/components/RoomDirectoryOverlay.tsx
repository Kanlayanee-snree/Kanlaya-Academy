import React from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { ACADEMY_ROOMS, AcademyRoom, RoomId } from '../data/academyData';

interface RoomDirectoryOverlayProps {
  rooms?: AcademyRoom[];
  visitedRooms: RoomId[];
  examinedRelics: string[];
  onSelectRoom: (roomId: RoomId) => void;
  onWalkToRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

export const RoomDirectoryOverlay: React.FC<RoomDirectoryOverlayProps> = ({
  rooms = ACADEMY_ROOMS,
  visitedRooms,
  examinedRelics,
  onSelectRoom,
  onWalkToRoom,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 bg-castle-void/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Academy Wings & Rooms Directory"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-lg bg-castle-bg border border-castle-border/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-castle-bg/95 border-b border-castle-border/15 backdrop-blur-sm">
          <div>
            <p className="text-xs text-starlight-muted">
              Architectural Floor Plan · {rooms.length} Interconnected 3D Chambers
            </p>
            <h2 className="font-display text-2xl font-semibold text-starlight mt-0.5">
              Academy Wings &amp; 3D Chambers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rooms directory"
            className="p-2 text-starlight-soft hover:text-starlight hover:bg-castle-surface rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map((room: AcademyRoom) => {
            const visited = visitedRooms.includes(room.id);
            const foundInRoom = room.relics.filter((r) => examinedRelics.includes(r.id)).length;
            const objectPos =
              room.interiorFocus === 'left'
                ? 'object-left'
                : room.interiorFocus === 'right'
                  ? 'object-right'
                  : 'object-center';

            return (
              <div
                key={room.id}
                className="group flex flex-col rounded-md overflow-hidden bg-castle-surface border border-castle-border/20 hover:border-gold/55 transition-colors"
              >
                <div className="relative aspect-video overflow-hidden bg-castle-void">
                  <img
                    src={room.interiorImage}
                    alt={`${room.name} isometric dollhouse cutaway interior`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-castle-bg/90 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-starlight-soft">
                    <span className="font-mono-tabular">
                      0{room.order} · {foundInRoom}/{room.relics.length} relics
                    </span>
                    {visited && (
                      <span className="inline-flex items-center gap-1 text-gold">
                        <Check className="w-3.5 h-3.5" />
                        Visited
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col flex-1 p-4">
                  <p className="text-xs text-starlight-muted">{room.wingLabel}</p>
                  <h3 className="font-display text-lg font-semibold text-starlight mt-1">
                    {room.name}
                  </h3>
                  <p className="text-xs text-gold mt-0.5">{room.portfolioSection}</p>
                  <p className="text-xs text-starlight-muted leading-relaxed mt-2 line-clamp-2 flex-1">
                    {room.story}
                  </p>

                  <div className="mt-4 pt-3 border-t border-castle-border/15 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onWalkToRoom(room.id);
                      }}
                      className="text-xs font-medium text-starlight-soft hover:text-starlight transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded px-1 py-0.5"
                    >
                      Cast Travel Spell
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectRoom(room.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
                    >
                      Enter Chamber
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
