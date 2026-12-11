import React, { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import type { AcademyRoom } from '../data/academyData';
import { getCatHintForRoom, getRoomCompanionActivity } from '../domain/characterState';
import { soundEngine } from '../utils/soundEngine';

interface CompanionCornerProps {
  room: AcademyRoom;
  compact?: boolean;
  minimal?: boolean;
}

const PANG_SPRITE_SRC = '/src/assets/sprites/pang_idle.png';
const CAT_IDLE_SPRITE_SRC = '/src/assets/sprites/cat_idle.png';
const CAT_SLEEP_SPRITE_SRC = '/src/assets/sprites/cat_sleep.png';

function getActivityCaption(pangActivity: string, catActivity: string): string {
  if (catActivity === 'sleeping') {
    if (pangActivity === 'reading') {
      return 'Pang is reading quietly while her black cat naps nearby.';
    }
    return 'Cozy sanctuary — her black cat is curled up sleeping.';
  }
  if (pangActivity === 'gardening') {
    return 'Pang is tending the greenhouse plants with her familiar.';
  }
  if (pangActivity === 'spellcasting') {
    return 'Pang has her wand ready while her black cat watches.';
  }
  return 'Pang and her black cat familiar are exploring together.';
}

export const CompanionCorner: React.FC<CompanionCornerProps> = ({
  room,
  compact = false,
  minimal = false,
}) => {
  const { pangActivity, catActivity } = getRoomCompanionActivity(room.id);
  const [petted, setPetted] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setPetted(false);
    setShowHint(false);
  }, [room.id]);

  const handlePet = () => {
    setPetted(true);
    soundEngine.playCatPurr();
    window.setTimeout(() => setPetted(false), 1800);
  };

  const catSpriteSrc = catActivity === 'sleeping' ? CAT_SLEEP_SPRITE_SRC : CAT_IDLE_SPRITE_SRC;
  const caption = getActivityCaption(pangActivity, catActivity);

  if (minimal) {
    return (
      <div className="relative inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-room-void/78 backdrop-blur-md border border-room-border/25 shadow-lg">
        <div className="flex items-end gap-1 shrink-0">
          <img
            src={PANG_SPRITE_SRC}
            alt="Pang pixel-art witch"
            className="h-6 w-auto object-contain pixel-art-crisp"
            style={{ imageRendering: 'pixelated' }}
          />
          <img
            src={catSpriteSrc}
            alt={catActivity === 'sleeping' ? 'Sleeping black cat familiar' : 'Black cat familiar'}
            className="h-4 w-auto object-contain pixel-art-crisp"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <span className="text-xs font-medium text-room-text whitespace-nowrap">
          Pang &amp; Black Cat
        </span>
        <button
          type="button"
          onClick={handlePet}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-room-text bg-room-elevated/90 hover:bg-room-surface border border-room-border/25 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
        >
          <Heart
            className={`w-3 h-3 ${petted ? 'text-rose fill-rose' : 'text-room-amber'}`}
          />
          {petted ? 'Purring~' : 'Pet Cat'}
        </button>
        <button
          type="button"
          onClick={() => setShowHint((prev) => !prev)}
          aria-expanded={showHint}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-room-soft bg-room-bg/90 hover:bg-room-elevated border border-room-border/25 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
        >
          <Sparkles className="w-3 h-3 text-room-amber" />
          Cat Hint
        </button>

        {showHint && (
          <p className="absolute bottom-full left-0 mb-2 w-72 max-w-[80vw] text-xs text-room-soft bg-room-void/95 border border-room-amber/35 rounded-lg px-3 py-2 shadow-xl leading-relaxed">
            {getCatHintForRoom(room)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${
        compact ? 'p-2.5' : 'mt-4 p-3.5'
      } rounded-md bg-room-surface/90 border border-room-border/20 flex flex-col gap-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-end gap-1.5 px-2 py-1 rounded bg-room-void border border-room-border/15 shrink-0">
            <img
              src={PANG_SPRITE_SRC}
              alt="Pang pixel-art witch"
              className={`${compact ? 'h-9' : 'h-11'} w-auto object-contain pixel-art-crisp`}
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src={catSpriteSrc}
              alt={catActivity === 'sleeping' ? 'Sleeping black cat familiar' : 'Black cat familiar'}
              className={`${compact ? 'h-5' : 'h-6'} w-auto object-contain pixel-art-crisp`}
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-room-text">Pang &amp; Black Cat</p>
            <p className="text-xs text-room-muted leading-snug mt-0.5">{caption}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePet}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-room-text bg-room-elevated hover:bg-room-surface border border-room-border/25 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
          >
            <Heart
              className={`w-3.5 h-3.5 ${petted ? 'text-rose fill-rose' : 'text-room-amber'}`}
            />
            {petted ? 'Purring~' : 'Pet Cat'}
          </button>

          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            aria-expanded={showHint}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-room-soft bg-room-bg hover:bg-room-elevated border border-room-border/25 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-room-amber"
          >
            <Sparkles className="w-3.5 h-3.5 text-room-amber" />
            Cat Hint
          </button>
        </div>
      </div>

      {showHint && (
        <p className="text-xs text-room-soft bg-room-void/90 border border-room-amber/30 rounded px-3 py-2 leading-relaxed">
          {getCatHintForRoom(room)}
        </p>
      )}
    </div>
  );
};
