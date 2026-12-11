import React, { useEffect, useMemo, useState } from 'react';
import { Lock, RotateCcw, SkipForward, Sparkles, Unlock, Wand2 } from 'lucide-react';
import type { AcademyRoom } from '../data/academyData';
import { parseSpellbookCommand } from '../domain/commandParser';
import {
  MATH_OPS,
  MathOp,
  MathSpellPuzzle,
  evaluateThreeNumberSpell,
  formatSpellEquation,
  solveThreeNumberSpell,
} from '../domain/mathSpell';

interface SpellbookBarProps {
  rooms: AcademyRoom[];
  activePuzzle: { room: AcademyRoom; puzzle: MathSpellPuzzle } | null;
  stardust: number;
  isOwner: boolean;
  onSelectRoomOrder: (order: number) => void;
  onSolveSpell: (room: AcademyRoom) => void;
  onSkipSpell: (room: AcademyRoom) => void;
  onCancelSpell: () => void;
  onOpenResume: () => void;
  onOpenInventory: () => void;
  onPetCat: () => void;
  onOpenOwnerAuth: () => void;
  onLogoutOwner: () => void;
}

const OP_LABELS: Record<MathOp, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

export const SpellbookBar: React.FC<SpellbookBarProps> = ({
  rooms,
  activePuzzle,
  stardust,
  isOwner,
  onSelectRoomOrder,
  onSolveSpell,
  onSkipSpell,
  onCancelSpell,
  onOpenResume,
  onOpenInventory,
  onPetCat,
  onOpenOwnerAuth,
  onLogoutOwner,
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [selectedOps, setSelectedOps] = useState<[MathOp | null, MathOp | null]>([null, null]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);

  useEffect(() => {
    setCommandInput('');
    setSelectedOps([null, null]);
    setFeedback(null);
    setHintText(null);
  }, [activePuzzle?.room.id, activePuzzle?.puzzle.numbers]);

  const solutions = useMemo(() => {
    if (!activePuzzle) return [];
    return solveThreeNumberSpell(activePuzzle.puzzle.numbers, activePuzzle.puzzle.target);
  }, [activePuzzle]);

  const submitOps = (ops: [MathOp, MathOp]) => {
    if (!activePuzzle) return;
    const evalRes = evaluateThreeNumberSpell(activePuzzle.puzzle.numbers, ops);
    if (!evalRes.valid || evalRes.result === undefined) {
      setFeedback(evalRes.error || 'Invalid spell arithmetic.');
      return;
    }

    if (Math.abs(evalRes.result - activePuzzle.puzzle.target) < 1e-6) {
      setFeedback(null);
      onSolveSpell(activePuzzle.room);
      return;
    }

    setFeedback(
      `${formatSpellEquation(activePuzzle.puzzle.numbers, ops)} (needs ${activePuzzle.puzzle.target}). Try another pair!`
    );
  };

  const handleOpClick = (op: MathOp) => {
    setFeedback(null);
    if (!selectedOps[0]) {
      setSelectedOps([op, null]);
      setCommandInput(op);
    } else if (!selectedOps[1]) {
      const next: [MathOp, MathOp] = [selectedOps[0], op];
      setSelectedOps(next);
      setCommandInput(`${next[0]}${next[1]}`);
    } else {
      setSelectedOps([op, null]);
      setCommandInput(op);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = parseSpellbookCommand(commandInput);

    if (cmd.type === 'empty') {
      if (activePuzzle && selectedOps[0] && selectedOps[1]) {
        submitOps([selectedOps[0], selectedOps[1]]);
      } else {
        setFeedback('Type a command (help, 1-6, resume) or two operators (++).');
      }
      return;
    }

    if (cmd.type === 'operators') {
      if (!activePuzzle) {
        setFeedback('Select a room destination (1–6) first before casting operators.');
        return;
      }
      setSelectedOps(cmd.ops);
      submitOps(cmd.ops);
      return;
    }

    if (cmd.type === 'select-room') {
      const exists = rooms.some((r) => r.order === cmd.roomOrder);
      if (!exists) {
        setFeedback(`Choose a room between 1 and ${rooms.length}.`);
        return;
      }
      onSelectRoomOrder(cmd.roomOrder);
      setCommandInput('');
      return;
    }

    if (cmd.type === 'skip') {
      if (activePuzzle) {
        onSkipSpell(activePuzzle.room);
      } else {
        setFeedback('No active spell to skip.');
      }
      return;
    }

    if (cmd.type === 'back') {
      onCancelSpell();
      setCommandInput('');
      return;
    }

    if (cmd.type === 'resume') {
      onOpenResume();
      setCommandInput('');
      return;
    }

    if (cmd.type === 'inventory') {
      onOpenInventory();
      setCommandInput('');
      return;
    }

    if (cmd.type === 'pet') {
      onPetCat();
      setFeedback('Meow~ Pang’s black cat purrs happily!');
      setCommandInput('');
      return;
    }

    if (cmd.type === 'help') {
      setFeedback('Commands: 1–6 (travel), ++/*+/- (operators), skip, back, resume, inventory, pet.');
      setCommandInput('');
      return;
    }

    if (cmd.type === 'map') {
      onCancelSpell();
      setCommandInput('');
      return;
    }

    setFeedback(`Unknown spell "${commandInput}". Type "help" for commands.`);
  };

  const handleInputChange = (val: string) => {
    setCommandInput(val);
    setFeedback(null);
    if (activePuzzle) {
      const parsed = parseSpellbookCommand(val);
      if (parsed.type === 'operators') {
        setSelectedOps(parsed.ops);
      } else if (val.trim().length === 0) {
        setSelectedOps([null, null]);
      }
    }
  };

  const showCatHint = () => {
    if (!activePuzzle) return;
    if (solutions.length > 0) {
      const [firstOp] = solutions[0];
      setHintText(`Meow~ Try starting with "${OP_LABELS[firstOp]}" as your first operator!`);
    }
  };

  return (
    <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-30 w-[min(95vw,760px)] pointer-events-auto">
      <div className="rounded-xl bg-castle-bg/88 backdrop-blur-md border border-castle-border/30 shadow-2xl px-3.5 py-2.5 space-y-2">
        {/* Top Row: Active Puzzle OR Compact Room Selector + Stardust & Owner Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {activePuzzle ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-bright">
                <Wand2 className="w-3.5 h-3.5" />
                {activePuzzle.room.shortName} (Target: {activePuzzle.puzzle.target})
              </span>
              <span className="px-2.5 py-0.5 rounded bg-castle-void/90 border border-gold/40 font-mono-tabular text-xs text-starlight">
                {formatSpellEquation(activePuzzle.puzzle.numbers, selectedOps)}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              {rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onSelectRoomOrder(room.order)}
                  className="px-2 py-1 text-[11px] font-medium text-starlight-soft bg-castle-surface/85 hover:bg-castle-elevated hover:text-starlight border border-castle-border/20 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {room.shortName}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              data-testid="stardust-badge"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-castle-surface border border-gold/40 text-[11px] font-mono-tabular text-gold-bright"
            >
              <Sparkles className="w-3 h-3" />
              {stardust} Stardust
            </span>

            {isOwner ? (
              <button
                type="button"
                onClick={onLogoutOwner}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold text-gold-ink text-[11px] font-semibold cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                Owner Mode
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenOwnerAuth}
                aria-label="Owner Login"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-castle-surface/80 hover:bg-castle-elevated text-starlight-muted hover:text-starlight border border-castle-border/20 text-[11px] cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                Admin
              </button>
            )}
          </div>
        </div>

        {/* Active Puzzle Touch Operator Buttons + Hint + Skip */}
        {activePuzzle && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {MATH_OPS.map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => handleOpClick(op)}
                  aria-label={`Operator ${op}`}
                  className="w-8 h-8 rounded bg-castle-surface hover:bg-castle-elevated border border-castle-border/30 text-sm font-mono-tabular font-bold text-starlight cursor-pointer"
                >
                  {OP_LABELS[op]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSelectedOps([null, null]);
                  setCommandInput('');
                  setFeedback(null);
                }}
                aria-label="Clear operators"
                className="p-1.5 rounded bg-castle-surface/70 hover:bg-castle-elevated text-starlight-muted hover:text-starlight border border-castle-border/20 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={showCatHint}
                className="px-2.5 py-1 text-[11px] font-medium text-starlight-soft bg-castle-surface hover:bg-castle-elevated border border-castle-border/25 rounded cursor-pointer"
              >
                Cat Hint
              </button>
              <button
                type="button"
                onClick={() => onSkipSpell(activePuzzle.room)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-starlight-muted hover:text-starlight bg-castle-void/70 border border-castle-border/20 rounded cursor-pointer"
              >
                <SkipForward className="w-3 h-3" />
                Skip Spell
              </button>
              <button
                type="button"
                onClick={onCancelSpell}
                className="px-2 py-1 text-[11px] text-starlight-muted hover:text-starlight cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Persistent Spellbook Command Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={commandInput}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={
              activePuzzle
                ? 'Type 2 operators (e.g. ++, *+) or "skip" and press Enter…'
                : 'Spellbook command: type 1–6 to cast travel spell, or "help", "resume", "pet"…'
            }
            aria-label="Spellbook command input"
            className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-md bg-castle-void/90 border border-castle-border/25 text-starlight placeholder:text-starlight-muted focus:outline-none focus:border-gold font-mono-tabular"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activePuzzle ? 'Cast Spell' : 'Run'}
          </button>
        </form>

        {(feedback || hintText) && (
          <p className="text-[11px] text-gold-bright leading-snug">
            {feedback || hintText}
          </p>
        )}
      </div>
    </div>
  );
};
