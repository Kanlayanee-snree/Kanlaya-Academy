import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MagicalLetterIntro } from './MagicalLetterIntro';

describe('MagicalLetterIntro', () => {
  it('renders physical 3D envelope flap, wax seal, and emerging letter sheet', () => {
    render(<MagicalLetterIntro onComplete={vi.fn()} />);

    expect(screen.getByTestId('envelope-shell')).toHaveAttribute('data-envelope-visible', 'true');
    expect(screen.getByTestId('envelope-flap')).toBeInTheDocument();
    expect(screen.getByTestId('wax-seal')).toBeInTheDocument();
    expect(screen.getByTestId('emerging-letter-sheet')).toBeInTheDocument();
  });

  it('calls onComplete immediately when clicking Skip Intro', () => {
    const onComplete = vi.fn();
    render(<MagicalLetterIntro onComplete={onComplete} />);

    fireEvent.click(screen.getByRole('button', { name: /Skip Intro/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('toggles pause state cleanly when clicking Pause button', () => {
    render(<MagicalLetterIntro onComplete={vi.fn()} />);

    const pauseBtn = screen.getByRole('button', { name: /Pause/i });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(pauseBtn);
    const resumeBtn = screen.getByRole('button', { name: /Resume/i });
    expect(resumeBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
