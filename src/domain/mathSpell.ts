export type MathOp = '+' | '-' | '*' | '/';

export const MATH_OPS: readonly MathOp[] = ['+', '-', '*', '/'] as const;

export interface MathSpellPuzzle {
  target: number;
  numbers: [number, number, number];
}

export interface SpellEvaluationResult {
  valid: boolean;
  result?: number;
  error?: string;
}

const EPSILON = 1e-6;

function applyOp(a: number, b: number, op: MathOp): SpellEvaluationResult {
  switch (op) {
    case '+':
      return { valid: true, result: a + b };
    case '-':
      return { valid: true, result: a - b };
    case '*':
      return { valid: true, result: a * b };
    case '/':
      if (Math.abs(b) < EPSILON) {
        return { valid: false, error: 'Cannot divide by zero.' };
      }
      return { valid: true, result: a / b };
  }
}

/**
 * Safely evaluate a 3-number, 2-operator expression respecting standard
 * mathematical precedence (`*` and `/` before `+` and `-`) without `eval`.
 */
export function evaluateThreeNumberSpell(
  numbers: readonly [number, number, number],
  ops: readonly [MathOp, MathOp]
): SpellEvaluationResult {
  const [n1, n2, n3] = numbers;
  const [op1, op2] = ops;

  const op1High = op1 === '*' || op1 === '/';
  const op2High = op2 === '*' || op2 === '/';

  if (!op1High && op2High) {
    const right = applyOp(n2, n3, op2);
    if (!right.valid || right.result === undefined) return right;
    return applyOp(n1, right.result, op1);
  }

  const left = applyOp(n1, n2, op1);
  if (!left.valid || left.result === undefined) return left;
  return applyOp(left.result, n3, op2);
}

/**
 * Find all valid 2-operator solutions that evaluate `numbers` (in fixed order) to `target`.
 */
export function solveThreeNumberSpell(
  numbers: readonly [number, number, number],
  target: number
): Array<[MathOp, MathOp]> {
  const solutions: Array<[MathOp, MathOp]> = [];
  for (const op1 of MATH_OPS) {
    for (const op2 of MATH_OPS) {
      const res = evaluateThreeNumberSpell(numbers, [op1, op2]);
      if (res.valid && res.result !== undefined && Math.abs(res.result - target) < EPSILON) {
        solutions.push([op1, op2]);
      }
    }
  }
  return solutions;
}

/**
 * Parse shorthand operator commands such as "++", "*+", "/-", or "×÷".
 */
export function parseOperatorShorthand(
  raw: string
): { ok: true; ops: [MathOp, MathOp] } | { ok: false; error: string } {
  const normalized = raw
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');

  if (normalized.length !== 2) {
    return {
      ok: false,
      error: 'Enter exactly two operators (e.g. ++, *+, /-).',
    };
  }

  const c1 = normalized[0] as MathOp;
  const c2 = normalized[1] as MathOp;
  if (!MATH_OPS.includes(c1) || !MATH_OPS.includes(c2)) {
    return {
      ok: false,
      error: 'Only +, -, *, and / operators are allowed.',
    };
  }

  return { ok: true, ops: [c1, c2] };
}

/**
 * Format an interactive equation preview string for the Spellbook UI.
 */
export function formatSpellEquation(
  numbers: readonly [number, number, number],
  ops: readonly [MathOp | null, MathOp | null]
): string {
  const [n1, n2, n3] = numbers;
  const s1 = ops[0] ?? '?';
  const s2 = ops[1] ?? '?';
  if (ops[0] && ops[1]) {
    const res = evaluateThreeNumberSpell(numbers, [ops[0], ops[1]]);
    if (res.valid && res.result !== undefined) {
      const formatted = Number.isInteger(res.result)
        ? String(res.result)
        : res.result.toFixed(2).replace(/\.?0+$/, '');
      return `${n1} ${s1} ${n2} ${s2} ${n3} = ${formatted}`;
    }
  }
  return `${n1} ${s1} ${n2} ${s2} ${n3}`;
}

/**
 * Generate a random 3-positive-integer puzzle (each in 1..9) guaranteed to have
 * at least one verified 2-operator solution equaling `target`.
 */
export function generateSolvableSpell(target: number): MathSpellPuzzle {
  for (let attempt = 0; attempt < 250; attempt++) {
    const numbers: [number, number, number] = [
      1 + Math.floor(Math.random() * 9),
      1 + Math.floor(Math.random() * 9),
      1 + Math.floor(Math.random() * 9),
    ];
    if (solveThreeNumberSpell(numbers, target).length > 0) {
      return { target, numbers };
    }
  }

  // Deterministic fallback guaranteed valid for any positive integer target
  const safeSecond = Math.max(1, target);
  return { target, numbers: [1, safeSecond, 1] };
}
