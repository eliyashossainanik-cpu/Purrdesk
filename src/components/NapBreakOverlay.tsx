import {
  Droplets,
  Eye,
  Footprints,
  Play,
  StretchHorizontal,
  X,
} from 'lucide-react';
import { BREAK_IDEAS } from '../data/catalog';
import type { BreakDisplayMode, CatStyle } from '../types/mokataps';
import { formatTimer } from '../utils/logic';
import { CatStage } from './CatStage';

interface NapBreakOverlayProps {
  mode: BreakDisplayMode;
  style: CatStyle;
  secondsLeft: number;
  totalSeconds: number;
  running: boolean;
  onToggle: () => void;
  onSkipToFocus: () => void;
  onDismiss: () => void;
  ideaIndex: number;
}

const REST_CHIPS = [
  { label: 'Stretch', icon: StretchHorizontal },
  { label: 'Drink water', icon: Droplets },
  { label: 'Look far away', icon: Eye },
  { label: 'Walk a little', icon: Footprints },
];

export function NapBreakOverlay({
  mode,
  style,
  secondsLeft,
  totalSeconds,
  running,
  onToggle,
  onSkipToFocus,
  onDismiss,
  ideaIndex,
}: NapBreakOverlayProps) {
  const idea = BREAK_IDEAS[ideaIndex % BREAK_IDEAS.length];
  const progressPct =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, Math.round((secondsLeft / totalSeconds) * 100)))
      : 0;

  if (mode === 'corner') {
    return (
      <div
        role="status"
        aria-label="Nap break in corner"
        className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-40 w-[calc(100%-2rem)] max-w-xs rounded-2xl bg-surface border border-warm shadow-xl p-4"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-ink font-display font-semibold text-sm">Nap break</span>
          <span className="font-mono-tabular text-sm font-semibold text-[#5CB874]">
            {formatTimer(secondsLeft)}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-soft overflow-hidden mb-2.5">
          <div
            className="h-full bg-[#5CB874] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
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
            End break early
          </button>
        </div>
      </div>
    );
  }

  // Dark cozy full-screen rest screen matching the classic curled-up basket break
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nap break"
      className="fixed inset-0 z-50 bg-[#0F1310]/92 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center text-[#F3EFE8]"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Close nap break"
        className="absolute top-5 right-5 p-2.5 rounded-full text-[#B9C2BA] hover:bg-white/10 cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Giant countdown + green progress bar */}
      <div className="w-full max-w-xs space-y-2 mb-4">
        <p className="font-mono-tabular text-6xl sm:text-7xl font-bold tracking-tight text-white">
          {formatTimer(secondsLeft)}
        </p>
        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-[#64C47C] transition-all duration-500 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Curled-up cat in woven basket */}
      <div className="flex justify-center my-1">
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

      <p className="text-sm sm:text-base text-[#D7DED8] max-w-md leading-relaxed mt-1">
        The cat is lying on your work. Stand up, stretch, drink some water.
      </p>

      {/* Rest idea chips */}
      <div className="flex flex-wrap items-center justify-center gap-2 mt-5 max-w-lg">
        {REST_CHIPS.map(({ label, icon: Icon }) => (
          <span
            key={label}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#F1F5F1]"
          >
            <Icon className="w-3.5 h-3.5 text-[#F4C54C]" />
            {label}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <button
          type="button"
          onClick={onToggle}
          className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 transition-colors cursor-pointer"
        >
          {running ? 'Pause break' : 'Resume break'}
        </button>
        <button
          type="button"
          onClick={onSkipToFocus}
          className="px-5 py-2.5 rounded-xl bg-[#64C47C] text-[#0E1710] text-sm font-bold hover:bg-[#76D48E] transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          End break early
        </button>
      </div>
    </div>
  );
}
