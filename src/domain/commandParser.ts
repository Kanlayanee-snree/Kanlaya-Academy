import { MathOp, parseOperatorShorthand } from './mathSpell';

export type SpellbookCommand =
  | { type: 'empty' }
  | { type: 'operators'; ops: [MathOp, MathOp] }
  | { type: 'select-room'; roomOrder: number }
  | { type: 'help' }
  | { type: 'map' }
  | { type: 'resume' }
  | { type: 'skip' }
  | { type: 'inventory' }
  | { type: 'pet' }
  | { type: 'back' }
  | { type: 'unknown'; raw: string };

/**
 * Parse a user-entered Spellbook command or 2-operator shorthand.
 */
export function parseSpellbookCommand(raw: string): SpellbookCommand {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { type: 'empty' };
  }

  const parsedOps = parseOperatorShorthand(trimmed);
  if (parsedOps.ok) {
    return { type: 'operators', ops: parsedOps.ops };
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'help' || lower === '?') return { type: 'help' };
  if (lower === 'map') return { type: 'map' };
  if (lower === 'resume' || lower === 'portfolio') return { type: 'resume' };
  if (lower === 'skip') return { type: 'skip' };
  if (lower === 'inventory' || lower === 'journal' || lower === 'bag') {
    return { type: 'inventory' };
  }
  if (lower === 'pet' || lower === 'cat') return { type: 'pet' };
  if (lower === 'back' || lower === 'cancel') return { type: 'back' };

  if (/^[1-9]$/.test(lower)) {
    return { type: 'select-room', roomOrder: Number(lower) };
  }

  return { type: 'unknown', raw: trimmed };
}
