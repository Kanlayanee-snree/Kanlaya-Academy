import { describe, expect, it } from 'vitest';
import {
  evaluateThreeNumberSpell,
  formatSpellEquation,
  generateSolvableSpell,
  parseOperatorShorthand,
  solveThreeNumberSpell,
} from './mathSpell';

describe('mathSpell (RED -> GREEN -> REFACTOR)', () => {
  it('evaluates 3 numbers and 2 operators with standard precedence without eval', () => {
    // 2 + 3 * 2 = 8 (multiplication before addition)
    expect(evaluateThreeNumberSpell([2, 3, 2], ['+', '*'])).toEqual({
      valid: true,
      result: 8,
    });

    // 9 - 6 / 2 = 6 (division before subtraction)
    expect(evaluateThreeNumberSpell([9, 6, 2], ['-', '/'])).toEqual({
      valid: true,
      result: 6,
    });

    // 4 + 2 + 1 = 7
    expect(evaluateThreeNumberSpell([4, 2, 1], ['+', '+'])).toEqual({
      valid: true,
      result: 7,
    });
  });

  it('rejects division by zero safely', () => {
    const res = evaluateThreeNumberSpell([5, 0, 2], ['/', '+']);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/zero/i);
  });

  it('parses shorthand operator commands cleanly', () => {
    expect(parseOperatorShorthand('++')).toEqual({ ok: true, ops: ['+', '+'] });
    expect(parseOperatorShorthand(' * + ')).toEqual({ ok: true, ops: ['*', '+'] });
    expect(parseOperatorShorthand('/-')).toEqual({ ok: true, ops: ['/', '-'] });
    expect(parseOperatorShorthand('×÷')).toEqual({ ok: true, ops: ['*', '/'] });

    expect(parseOperatorShorthand('+').ok).toBe(false);
    expect(parseOperatorShorthand('+++').ok).toBe(false);
    expect(parseOperatorShorthand('ab').ok).toBe(false);
  });

  it('formats equation preview cleanly', () => {
    expect(formatSpellEquation([4, 2, 1], ['+', '+'])).toBe('4 + 2 + 1 = 7');
    expect(formatSpellEquation([4, 2, 1], ['+', null])).toBe('4 + 2 ? 1');
  });

  it('always generates solvable 3-positive-integer puzzles for targets 1 through 6', () => {
    for (let target = 1; target <= 6; target++) {
      for (let i = 0; i < 60; i++) {
        const puzzle = generateSolvableSpell(target);
        expect(puzzle.target).toBe(target);
        expect(puzzle.numbers).toHaveLength(3);
        for (const n of puzzle.numbers) {
          expect(Number.isInteger(n)).toBe(true);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(9);
        }
        const solutions = solveThreeNumberSpell(puzzle.numbers, target);
        expect(solutions.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
