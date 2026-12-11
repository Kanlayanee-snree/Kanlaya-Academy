import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PROFILE, ROOM_MAP } from '../data/academyData';
import { RoomInteriorView } from './RoomInteriorView';

describe('RoomInteriorView interactive RPG zoom', () => {
  it('opens in 3D room exploration view with zone buttons and CompanionCorner', () => {
    const room = ROOM_MAP['academic-career-hall'];
    render(
      <RoomInteriorView
        room={room}
        profile={DEFAULT_PROFILE}
        examinedRelics={[]}
        onInspectRelic={vi.fn()}
        onNavigateRoom={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const stage = screen.getByTestId('room-camera-stage');
    expect(stage.style.transform).toBe('scale(1)');
    expect(screen.getByText(/Pang & Black Cat/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Inspect Oak Trophy & Certificate Cabinet/i })
    ).toBeInTheDocument();
  });

  it('zooms into a selected zone and displays its dossier in the Smart-Side card', () => {
    const room = ROOM_MAP['academic-career-hall'];
    const onInspectRelic = vi.fn();

    render(
      <RoomInteriorView
        room={room}
        profile={DEFAULT_PROFILE}
        examinedRelics={[]}
        onInspectRelic={onInspectRelic}
        onNavigateRoom={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Inspect Oak Trophy & Certificate Cabinet/i })
    );

    const stage = screen.getByTestId('room-camera-stage');
    expect(stage.style.transform).toBe('scale(1.9)');
    expect(onInspectRelic).toHaveBeenCalledWith('hall-trophies');
    expect(screen.getByText(/Honors, Certificates & Recognition/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Zoom Out/i }));
    expect(stage.style.transform).toBe('scale(1)');
  });

  it('calls onClose when clicking Return to Map', () => {
    const onClose = vi.fn();
    render(
      <RoomInteriorView
        room={ROOM_MAP['tree-of-knowledge']}
        profile={DEFAULT_PROFILE}
        examinedRelics={[]}
        onInspectRelic={vi.fn()}
        onNavigateRoom={vi.fn()}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Return to Map/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('docks the Smart-Side dossier card on the opposite side of the focused prop', () => {
    const room = ROOM_MAP['academic-career-hall'];
    render(
      <RoomInteriorView
        room={room}
        profile={DEFAULT_PROFILE}
        examinedRelics={[]}
        onInspectRelic={vi.fn()}
        onNavigateRoom={vi.fn()}
        onClose={vi.fn()}
      />
    );

    // Left-side prop (x: 24) -> dossier card docks on the right and active pin hides
    const trophyBtn = screen.getByRole('button', {
      name: /Inspect Oak Trophy & Certificate Cabinet/i,
    });
    fireEvent.click(trophyBtn);
    expect(trophyBtn.className).toContain('opacity-0');
    expect(trophyBtn.className).toContain('pointer-events-none');
    const card = screen.getByTestId('zone-dossier-card');
    expect(card.className).toContain('sm:right-5');

    // Right-side prop (x: 74) -> dossier card switches to the left
    fireEvent.click(
      screen.getByRole('button', { name: /Inspect Stream I\.T\. Consulting Guild Board/i })
    );
    expect(screen.getByTestId('zone-dossier-card').className).toContain('sm:left-5');
  });
});
