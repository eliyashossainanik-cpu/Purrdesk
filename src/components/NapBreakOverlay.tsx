import { Coffee, Play, X } from 'lucide-react';
import { BREAK_IDEAS } from '../data/catalog';
import type { BreakDisplayMode, CatStyle } from '../types/mokataps';
import { formatTimer } from '../utils/logic';
import { CatStage } from './CatStage';

interface NapBreakOverlayProps {
  mode: BreakDisplayMode;
  style: CatStyle;
  secondsLeft: number;
  running: boolean;
  onToggle: () => void;
  onSkipToFocus: () => void;
  onDismiss: () => void;
  ideaIndex: number;
}

export function NapBreakOverlay({
  mode,
  style,
  secondsLeft,
  running,
  onToggle,
  onSkipToFocus,
  onDismiss,
  ideaIndex,
}: NapBreakOverlayProps) {
  const idea = BREAK_IDEAS[ideaIndex % BREAK_IDEAS.length];

  if (mode === 'corner') {
    return (
      <div
        role="status"
        aria-label="Nap break in corner"
        className="fixed bottom-5 right-5 z-40 w-80 rounded-2xl bg-surface border border-warm shadow-xl p-4"
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-ink font-display font-semibold text-sm">
            <Coffee className="w-4 h-4 text-accent" />
            <span>Nap break</span>
          </div>
          <span className="font-mono-tabular text-sm font-semibold text-accent">
            {formatTimer(secondsLeft)}
          </span>
        </div>
        <p className="text-xs text-ink-soft leading-relaxed mb-3">{idea}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onToggle}
            className="flex-1 py-2 px-3 rounded-xl bg-soft text-ink text-xs font-semibold hover:bg-deep transition-colors cursor-pointer"
          >
            {running ? 'Pause' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={onSkipToFocus}
            className="flex-1 py-2 px-3 rounded-xl bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            Back to focus
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nap break"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-canvas border border-warm shadow-2xl p-7 text-center">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close nap break"
          className="absolute top-4 right-4 p-2 rounded-full text-ink-muted hover:bg-deep cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <p className="text-xs font-semibold text-accent mb-1">Nap break</p>
        <h2 className="font-display text-3xl font-semibold text-ink mb-2">
          Time to step away.
        </h2>
        <p className="text-sm text-ink-soft max-w-xs mx-auto mb-3">{idea}</p>

        <div className="flex justify-center my-2">
          <CatStage
            style={style}
            timerSeconds={secondsLeft}
            timerRunning={running}
            onToggleTimer={onToggle}
            onAdjustMinutes={() => {}}
            lastKey={null}
            lastKeySide={null}
            keyTick={0}
            isPatting={false}
            onPatStart={() => {}}
            onPatEnd={() => {}}
            eyeTracking={false}
            typingAnimation={false}
            isSwatting={false}
            swatDomain={null}
            isNapping={true}
            showStickyNote={false}
            activeTask={null}
            pendingTasks={[]}
            promptingTask={false}
            onDismissPrompt={() => {}}
            onSelectTask={() => {}}
            onCompleteTask={() => {}}
            onAddTask={() => {}}
            compact
          />
        </div>

        <p className="font-mono-tabular text-4xl font-semibold text-ink mb-5">
          {formatTimer(secondsLeft)}
        </p>

        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={onToggle}
            className="px-5 py-2.5 rounded-xl bg-surface border border-warm text-ink text-sm font-semibold hover:bg-soft transition-colors cursor-pointer"
          >
            {running ? 'Pause break' : 'Resume break'}
          </button>
          <button
            type="button"
            onClick={onSkipToFocus}
            className="px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Back to focus
          </button>
        </div>
      </div>
    </div>
  );
}
