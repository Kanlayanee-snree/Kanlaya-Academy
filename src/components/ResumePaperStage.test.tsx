import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RESUME_MOCK_DATA } from '../data/resumeMockData';
import { ResumePaperStage } from './ResumePaperStage';

describe('ResumePaperStage', () => {
  it('renders modern mock resume for Kanlayanee Sangnaree and PDF download button', () => {
    render(<ResumePaperStage onEnterWorld={vi.fn()} onReplayIntro={vi.fn()} />);

    expect(screen.getByRole('heading', { name: /Kanlayanee Sangnaree/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Thammasat University/i })).toBeInTheDocument();
    expect(screen.getByText(/Stream I.T. Consulting/i)).toBeInTheDocument();

    const downloadLink = screen.getByRole('link', { name: /Download PDF/i });
    expect(downloadLink).toHaveAttribute(
      'href',
      '/src/assets/resume/Kanlayanee_Sangnaree_Resume_Mock.pdf'
    );
    expect(downloadLink).toHaveAttribute('download');
  });

  it('calls onEnterWorld when clicking Enter the Magical World and onReplayIntro on replay', () => {
    const onEnterWorld = vi.fn();
    const onReplayIntro = vi.fn();
    render(<ResumePaperStage onEnterWorld={onEnterWorld} onReplayIntro={onReplayIntro} />);

    fireEvent.click(screen.getByRole('button', { name: /Enter the Magical World/i }));
    expect(onEnterWorld).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Replay Letter/i }));
    expect(onReplayIntro).toHaveBeenCalledTimes(1);
  });

  it('renders seamless edge-to-edge PDF canvas when a custom PDF resume has been uploaded', () => {
    render(
      <ResumePaperStage
        resume={{
          ...RESUME_MOCK_DATA,
          isMock: false,
          pdfUrl: '/uploads/123-Kanlayanee_Sangnaree-CV.pdf',
          pdfFileName: 'Kanlayanee Sangnaree-CV.pdf',
        }}
        onEnterWorld={vi.fn()}
        onReplayIntro={vi.fn()}
      />
    );

    const viewer = screen.getByTestId('uploaded-pdf-viewer');
    expect(viewer).toHaveAttribute('aria-label', 'Kanlayanee Sangnaree-CV.pdf');
    expect(screen.queryByText(/View Structured Summary/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Download PDF/i })).toHaveAttribute(
      'href',
      '/uploads/123-Kanlayanee_Sangnaree-CV.pdf'
    );
  });
});
