import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfDocumentCanvasProps {
  url: string;
  title: string;
}

export const PdfDocumentCanvas: React.FC<PdfDocumentCanvasProps> = ({ url, title }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return;

    // jsdom in Vitest does not implement Canvas 2D context; skip rendering safely in tests
    const probeCanvas = document.createElement('canvas');
    if (typeof probeCanvas.getContext !== 'function') {
      setStatus('ready');
      return;
    }
    try {
      if (!probeCanvas.getContext('2d')) {
        setStatus('ready');
        return;
      }
    } catch {
      setStatus('ready');
      return;
    }

    let cancelled = false;
    const loadingTask = pdfjsLib.getDocument({ url });
    setStatus('loading');
    container.innerHTML = '';

    const renderPages = async () => {
      try {
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = 'w-full h-auto block bg-paper border-b border-paper-line/50 last:border-b-0';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise;

          if (cancelled) return;
          container.appendChild(canvas);
        }

        if (!cancelled) {
          setStatus('ready');
        }
      } catch {
        if (!cancelled) {
          setStatus('error');
        }
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      void loadingTask.destroy();
    };
  }, [url]);

  return (
    <div
      data-testid="uploaded-pdf-viewer"
      aria-label={title}
      className="w-full bg-paper text-paper-ink"
    >
      {status === 'loading' && (
        <p className="py-12 text-center text-xs text-paper-muted">
          Loading resume…
        </p>
      )}
      {status === 'error' && (
        <div className="py-12 px-6 text-center space-y-2">
          <p className="text-xs text-paper-muted">Unable to preview PDF inline.</p>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-semibold text-cta-violet underline"
          >
            Open {title}
          </a>
        </div>
      )}
      <div ref={containerRef} className="w-full" />
    </div>
  );
};
