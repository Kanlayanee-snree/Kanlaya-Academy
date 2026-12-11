import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ROOM_MAP } from '../data/academyData';
import { CompanionCorner } from './CompanionCorner';

describe('CompanionCorner', () => {
  it('renders sleeping cat sprite in Witch Sanctuary', () => {
    render(<CompanionCorner room={ROOM_MAP['witch-sanctuary']} />);
    const catImg = screen.getByAltText(/Sleeping black cat familiar/i) as HTMLImageElement;
    expect(catImg.getAttribute('src')).toContain('cat_sleep.png');
    expect(screen.getByText(/curled up sleeping/i)).toBeInTheDocument();
  });

  it('shows reading caption in Memory Library', () => {
    render(<CompanionCorner room={ROOM_MAP['memory-library']} />);
    const catImg = screen.getByAltText(/Sleeping black cat familiar/i) as HTMLImageElement;
    expect(catImg.getAttribute('src')).toContain('cat_sleep.png');
    expect(screen.getByText(/Pang is reading quietly/i)).toBeInTheDocument();
  });

  it('reacts to petting the cat and toggles Cat Hint', () => {
    const room = ROOM_MAP['tree-of-knowledge'];
    render(<CompanionCorner room={room} />);

    const petButton = screen.getByRole('button', { name: /Pet Cat/i });
    fireEvent.click(petButton);
    expect(screen.getByRole('button', { name: /Purring~/i })).toBeInTheDocument();

    const hintButton = screen.getByRole('button', { name: /Cat Hint/i });
    expect(hintButton).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(hintButton);
    expect(hintButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(new RegExp(room.relics[0].title, 'i'))).toBeInTheDocument();
  });
});
