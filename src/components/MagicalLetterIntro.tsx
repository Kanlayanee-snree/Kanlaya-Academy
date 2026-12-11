import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Pause, Play, Sparkles } from 'lucide-react';
import { INTRO_COPY, IntroCopy } from '../data/introCopy';
import {
  REDUCED_MOTION_INTRO_DURATION_MS,
  TOTAL_INTRO_DURATION_MS,
  generateLetterFloatConfigs,
  getIntroStageAtMs,
} from '../domain/introSequence';

interface MagicalLetterIntroProps {
  copy?: IntroCopy;
  onComplete: () => void;
}

interface FloatingLineProps {
  text: string;
  baseDelayMs: number;
  active: boolean;
  reducedMotion: boolean;
  className?: string;
}

const FloatingLine: React.FC<FloatingLineProps> = ({
  text,
  baseDelayMs,
  active,
  reducedMotion,
  className = '',
}) => {
  const configs = useMemo(() => generateLetterFloatConfigs(text), [text]);

  // Group into words so lines never wrap mid-word while each character floats independently
  const words = useMemo(() => {
    const groups: typeof configs[] = [];
    let current: typeof configs = [];
    for (const cfg of configs) {
      if (cfg.isSpace) {
        if (current.length > 0) {
          groups.push(current);
          current = [];
        }
        groups.push([cfg]);
      } else {
        current.push(cfg);
      }
    }
    if (current.length > 0) groups.push(current);
    return groups;
  }, [configs]);

  if (!active) {
    return null;
  }

  return (
    <span className={className}>
      {words.map((word, wIdx) => {
        if (word.length === 1 && word[0].isSpace) {
          return (
            <span key={`space-${wIdx}`} className="inline-block w-[0.3em]" aria-hidden="true">
              {' '}
            </span>
          );
        }

        return (
          <span key={`word-${wIdx}`} className="inline-block whitespace-nowrap">
            {word.map((cfg) => {
              if (reducedMotion) {
                return (
                  <span key={cfg.index} data-testid="floating-letter" className="inline-block">
                    {cfg.char}
                  </span>
                );
              }

              const floatStyle = {
                '--float-up': `${cfg.floatAmplitudeUpPx}px`,
                '--float-down': `${cfg.floatAmplitudeDownPx}px`,
                '--float-x': `${cfg.floatDriftXPx}px`,
                '--float-rot': `${cfg.floatRotateDeg}deg`,
                animationDuration: `${cfg.floatDurationSec}s`,
                animationDelay: `${cfg.floatPhaseSec}s`,
                animationDirection: cfg.direction,
              } as React.CSSProperties;

              return (
                <span
                  key={cfg.index}
                  className="inline-block animate-letter-rise"
                  style={{ animationDelay: `${baseDelayMs + cfg.riseDelayMs}ms` }}
                >
                  <span
                    data-testid="floating-letter"
                    className="animate-letter-float"
                    style={floatStyle}
                  >
                    {cfg.char}
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
};

export const MagicalLetterIntro: React.FC<MagicalLetterIntroProps> = ({
  copy = INTRO_COPY,
  onComplete,
}) => {
  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (isPaused || completedRef.current) return;

    let rafId = 0;
    let lastTime = performance.now();
    const targetDuration = prefersReducedMotion
      ? REDUCED_MOTION_INTRO_DURATION_MS
      : TOTAL_INTRO_DURATION_MS;

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;
      setElapsedMs((prev) => {
        const next = prev + dt;
        if (next >= targetDuration && !completedRef.current) {
          completedRef.current = true;
          window.setTimeout(onComplete, 0);
        }
        return next;
      });
      if (!completedRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPaused, onComplete, prefersReducedMotion]);

  const stage = getIntroStageAtMs(elapsedMs, prefersReducedMotion);
  const isSealGlowing = stage === 'seal-release';
  const isSealReleased =
    stage === 'flap-open' || stage === 'letter-rise' || stage === 'text-float' || stage === 'complete';
  const isFlapOpen =
    stage === 'flap-open' || stage === 'letter-rise' || stage === 'text-float' || stage === 'complete';
  const isLetterOut = stage === 'letter-rise' || stage === 'text-float' || stage === 'complete';
  const isEnvelopeHidden = stage === 'text-float' || stage === 'complete';

  return (
    <div
      className={`fixed inset-0 z-40 bg-castle-void/60 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 overflow-hidden ${
        isPaused ? 'intro-paused' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Enchanted Kanlaya Academy Welcome Letter"
    >
      {/* Unobtrusive Intro Controls */}
      <div className="fixed top-4 right-4 sm:right-7 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-pressed={isPaused}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-starlight-soft bg-castle-bg/80 hover:bg-castle-surface border border-castle-border/30 rounded-full backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          {isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 text-gold" />
              Resume
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-gold" />
              Pause
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            completedRef.current = true;
            onComplete();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded-full shadow-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
        >
          <FastForward className="w-3.5 h-3.5" />
          Skip Intro
        </button>
      </div>

      {/* Stage Container: Envelope opens, paper rises free, envelope vanishes */}
      <div
        className={`relative w-[min(92vw,520px)] h-[320px] sm:h-[340px] flex items-center justify-center ${
          prefersReducedMotion ? '' : 'animate-envelope-hover'
        }`}
        style={{ perspective: '1200px' }}
      >
        {/* Physical 3D Envelope Shell (vanishes smoothly once paper floats free) */}
        <div
          data-testid="envelope-shell"
          data-envelope-visible={String(!isEnvelopeHidden)}
          className={`relative w-[min(86vw,430px)] h-[240px] sm:h-[260px] transition-all duration-700 ease-in-out ${
            isEnvelopeHidden
              ? 'opacity-0 translate-y-12 scale-90 pointer-events-none'
              : 'opacity-100 translate-y-10 scale-100'
          }`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Layer 1: Envelope Back */}
          <div className="absolute inset-0 z-0 rounded-md bg-parchment-deep border border-parchment-shadow shadow-2xl" />

          {/* Layer 2: Front Envelope Pocket */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 rounded-md bg-parchment border border-parchment-shadow shadow-inner pointer-events-none"
            style={{
              clipPath: 'polygon(0 0, 50% 48%, 100% 0, 100% 100%, 0 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 rounded-md bg-parchment-deep/45 pointer-events-none"
            style={{
              clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
            }}
          />

          {/* Layer 3: Upper Triangular Flap rotating around its upper hinge */}
          <div
            data-testid="envelope-flap"
            aria-hidden="true"
            className={`absolute top-0 left-0 right-0 h-[56%] origin-top transition-transform duration-900 ease-in-out pointer-events-none ${
              isFlapOpen ? 'z-[5]' : 'z-30'
            }`}
            style={{
              transform: isFlapOpen ? 'rotateX(-176deg)' : 'rotateX(0deg)',
              backfaceVisibility: 'visible',
            }}
          >
            <div
              className="w-full h-full bg-parchment-deep border-t border-parchment-shadow shadow-md"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              }}
            />
          </div>

          {/* Layer 4: Crimson-Gold Wax Seal */}
          <div
            data-testid="wax-seal"
            aria-hidden="true"
            className={`absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-30 transition-all duration-500 pointer-events-none ${
              isSealReleased
                ? 'opacity-0 scale-125 -translate-y-6'
                : isSealGlowing
                  ? 'animate-wax-seal-pulse opacity-100'
                  : 'opacity-100'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-wax border-2 border-gold shadow-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-gold-bright" />
            </div>
          </div>
        </div>

        {/* Free-Floating Parchment Letter (rises from inside envelope, then centers gracefully) */}
        <div
          data-testid="emerging-letter-sheet"
          className={`absolute left-1/2 -translate-x-1/2 w-[min(92vw,510px)] rounded-md bg-parchment text-parchment-ink border-2 border-frame-gold-deep/65 px-6 py-6 sm:px-9 sm:py-8 transition-all duration-900 ease-out ${
            isEnvelopeHidden
              ? 'top-1/2 -translate-y-1/2 scale-100 opacity-100 z-30 animate-enchanted-glow'
              : isLetterOut
                ? 'top-1/2 -translate-y-[58%] scale-[0.95] opacity-100 z-10 shadow-2xl'
                : 'top-1/2 -translate-y-[32%] scale-[0.82] opacity-0 z-10 pointer-events-none'
          }`}
        >
          {/* Delicate inner gold hairline */}
          <div className="border border-frame-gold/75 rounded-sm px-4 py-5 sm:px-6 sm:py-6 space-y-3 text-center">
            <p className="font-storybook text-sm sm:text-base italic text-parchment-ink/80 leading-relaxed">
              <FloatingLine
                text={copy.salutation}
                baseDelayMs={0}
                active={isLetterOut}
                reducedMotion={prefersReducedMotion}
              />
            </p>

            <h1 className="font-harry text-xl sm:text-3xl font-bold text-parchment-ink leading-[1.8]">
              <FloatingLine
                text={copy.headline}
                baseDelayMs={180}
                active={isLetterOut}
                reducedMotion={prefersReducedMotion}
              />
            </h1>

            <p className="font-storybook text-sm sm:text-base text-parchment-ink/95 leading-[2]">
              <FloatingLine
                text={copy.body}
                baseDelayMs={440}
                active={isLetterOut}
                reducedMotion={prefersReducedMotion}
              />
            </p>

            <p className="font-storybook text-sm sm:text-base italic text-wax font-semibold text-right pt-2 leading-relaxed">
              <FloatingLine
                text={copy.signature}
                baseDelayMs={820}
                active={isLetterOut}
                reducedMotion={prefersReducedMotion}
              />
            </p>
          </div>
        </div>
      </div>

      {/* Subtle status cue */}
      <p className="mt-4 text-xs text-starlight-soft/90 game-hud-shadow tracking-wide">
        {isPaused ? 'Paused — click Resume to continue' : 'Opening your Kanlaya Academy invitation…'}
      </p>
    </div>
  );
};
