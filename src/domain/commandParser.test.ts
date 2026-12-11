import { describe, expect, it } from 'vitest';
import { parseSpellbookCommand } from './commandParser';

describe('commandParser (RED -> GREEN -> REFACTOR)', () => {
  it('parses operator shorthand when a spell puzzle is active', () => {
    expect(parseSpellbookCommand('++')).toEqual({ type: 'operators', ops: ['+', '+'] });
    expect(parseSpellbookCommand('*-')).toEqual({ type: 'operators', ops: ['*', '-'] });
  });

  it('parses navigation and utility commands', () => {
    expect(parseSpellbookCommand('help')).toEqual({ type: 'help' });
    expect(parseSpellbookCommand('MAP')).toEqual({ type: 'map' });
    expect(parseSpellbookCommand('resume')).toEqual({ type: 'resume' });
    expect(parseSpellbookCommand('skip')).toEqual({ type: 'skip' });
    expect(parseSpellbookCommand('inventory')).toEqual({ type: 'inventory' });
    expect(parseSpellbookCommand('pet')).toEqual({ type: 'pet' });
    expect(parseSpellbookCommand('back')).toEqual({ type: 'back' });
    expect(parseSpellbookCommand('3')).toEqual({ type: 'select-room', roomOrder: 3 });
  });

  it('returns invalid for unknown or empty input', () => {
    expect(parseSpellbookCommand('   ').type).toBe('empty');
    expect(parseSpellbookCommand('abracadabra').type).toBe('unknown');
  });
});
