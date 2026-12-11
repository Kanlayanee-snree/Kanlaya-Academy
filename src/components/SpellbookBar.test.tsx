import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ACADEMY_ROOMS } from '../data/academyData';
import { SpellbookBar } from './SpellbookBar';

describe('SpellbookBar', () => {
  it('renders Stardust badge, room buttons, and runs command input', () => {
    const onSelectRoomOrder = vi.fn();
    render(
      <SpellbookBar
        rooms={ACADEMY_ROOMS}
        activePuzzle={null}
        stardust={25}
        isOwner={false}
        onSelectRoomOrder={onSelectRoomOrder}
        onSolveSpell={vi.fn()}
        onSkipSpell={vi.fn()}
        onCancelSpell={vi.fn()}
        onOpenResume={vi.fn()}
        onOpenInventory={vi.fn()}
        onPetCat={vi.fn()}
        onOpenOwnerAuth={vi.fn()}
        onLogoutOwner={vi.fn()}
      />
    );

    expect(screen.getByTestId('stardust-badge')).toHaveTextContent('25 Stardust');

    const input = screen.getByLabelText(/Spellbook command input/i);
    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.submit(input.closest('form')!);
    expect(onSelectRoomOrder).toHaveBeenCalledWith(2);
  });

  it('solves math spell via shorthand operators and allows skipping', () => {
    const onSolveSpell = vi.fn();
    const onSkipSpell = vi.fn();
    const room = ACADEMY_ROOMS[1]; // order 2

    render(
      <SpellbookBar
        rooms={ACADEMY_ROOMS}
        activePuzzle={{ room, puzzle: { target: 2, numbers: [2, 1, 1] } }}
        stardust={0}
        isOwner={false}
        onSelectRoomOrder={vi.fn()}
        onSolveSpell={onSolveSpell}
        onSkipSpell={onSkipSpell}
        onCancelSpell={vi.fn()}
        onOpenResume={vi.fn()}
        onOpenInventory={vi.fn()}
        onPetCat={vi.fn()}
        onOpenOwnerAuth={vi.fn()}
        onLogoutOwner={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/Spellbook command input/i);
    fireEvent.change(input, { target: { value: '++' } });
    fireEvent.submit(input.closest('form')!);
    expect(onSolveSpell).not.toHaveBeenCalled(); // 1+1+1=3 != 2

    fireEvent.change(input, { target: { value: '+-' } });
    fireEvent.submit(input.closest('form')!);
    expect(onSolveSpell).toHaveBeenCalledWith(room);

    fireEvent.click(screen.getByRole('button', { name: /Skip Spell/i }));
    expect(onSkipSpell).toHaveBeenCalledWith(room);
  });
});
