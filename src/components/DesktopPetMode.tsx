import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, EyeOff, GripHorizontal } from 'lucide-react';
import { DEFAULT_STYLE } from '../data/catalog';
import type { PetSyncPayload } from '../types/electron';
import { audioEngine } from '../utils/audio';
import { isFocusWorkMode } from '../utils/logic';
import { CatStage } from './CatStage';

const INITIAL_PET_STATE: PetSyncPayload = {
  style: DEFAULT_STYLE,
  timerSeconds: 25 * 60,
  timerRunning: false,
  timerMode: 'focus',
  activeTaskTitle: null,
  showDesktopPet: true,
  hideOnFullscreen: true,
  theme: 'warm-cream',
  purrOnPat: true,
};

const AMBIENT_LEFT_KEYS = ['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x', 'c'];
const AMBIENT_RIGHT_KEYS = ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', 'n', 'm', ' '];

export function DesktopPetMode() {
  const [petState, setPetState] = useState<PetSyncPayload>(INITIAL_PET_STATE);
  const [isPatting, setIsPatting] = useState(false);
  const [isSwatting, setIsSwatting] = useState(false);
  const [swatTarget, setSwatTarget] = useState<string | null>(null);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [lastKeySide, setLastKeySide] = useState<'left' | 'right' | null>(null);
  const [keyTick, setKeyTick] = useState(0);
  const [externalCursor, setExternalCursor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-pet', 'true');
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.overflow = 'hidden';

    const api = window.purrdeskDesktop;
    if (!api) return;

    const unsubState = api.onPetState((incoming) => {
      setPetState(incoming);
    });
    const unsubSwat = api.onAppSwatted((payload) => {
      setSwatTarget(payload.target);
      setIsSwatting(true);
      audioEngine.playSwatBap();
      window.setTimeout(() => {
        setIsSwatting(false);
        setSwatTarget(null);
      }, 2200);
    });
    const unsubCursor = api.onCursorMove?.((pos) => {
      setExternalCursor(pos);
    });

    return () => {
      unsubState();
      unsubSwat();
      unsubCursor?.();
      document.documentElement.removeAttribute('data-pet');
    };
  }, []);

  const isWorking = petState.timerRunning && isFocusWorkMode(petState.timerMode);
  const isNapping =
    (petState.timerMode === 'short-break' || petState.timerMode === 'long-break') &&
    petState.timerRunning;

  // Ambient live keyboard tapping while Focus or Stopwatch is running so the floating cat stays lively!
  useEffect(() => {
    if (!isWorking || isPatting || isSwatting) return;
    let nextSide: 'left' | 'right' = 'left';
    const tap = () => {
      const pool = nextSide === 'left' ? AMBIENT_LEFT_KEYS : AMBIENT_RIGHT_KEYS;
      const key = pool[Math.floor(Math.random() * pool.length)];
      setLastKey(key);
      setLastKeySide(nextSide);
      setKeyTick((t) => t + 1);
      nextSide = nextSide === 'left' ? 'right' : 'left';
    };
    const id = window.setInterval(() => {
      if (Math.random() > 0.28) tap();
    }, 340);
    return () => window.clearInterval(id);
  }, [isWorking, isPatting, isSwatting]);

  const handleVirtualKey = useCallback((key: string) => {
    setLastKey(key);
    setLastKeySide(AMBIENT_LEFT_KEYS.includes(key) ? 'left' : 'right');
    setKeyTick((t) => t + 1);
    audioEngine.playKeyTap('creamy', 50);
  }, []);

  const handleMouseClick = useCallback(() => {
    audioEngine.playKeyTap('soft', 45);
  }, []);

  const handleToggleTimer = () => {
    void window.purrdeskDesktop?.sendPetAction('toggle-timer');
  };

  const handlePatStart = () => {
    setIsPatting(true);
    if (petState.purrOnPat) audioEngine.startPurr();
  };

  const handlePatEnd = () => {
    setIsPatting(false);
    audioEngine.stopPurr();
  };

  const activeTask = petState.activeTaskTitle
    ? { id: 'pet-task', title: petState.activeTaskTitle, done: false, createdAt: 0 }
    : null;

  return (
    <div className="w-screen h-screen flex flex-col items-center justify-end pb-2 select-none overflow-hidden group relative pet-drag-region">
      {/* Subtle hover micro-toolbar (transparent when idle) */}
      <div className="absolute top-1.5 right-2 z-30 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pet-no-drag">
        <span
          title="Drag cat anywhere"
          className="p-1.5 rounded-lg bg-[#2A2420]/75 text-white cursor-grab pet-drag-region"
        >
          <GripHorizontal className="w-3.5 h-3.5" />
        </span>
        <button
          type="button"
          onClick={() => void window.purrdeskDesktop?.showMainWindow()}
          title="Open PurrDesk"
          aria-label="Open PurrDesk main window"
          className="p-1.5 rounded-lg bg-[#2A2420]/80 text-white hover:bg-[#DF5D34] transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void window.purrdeskDesktop?.sendPetAction('hide-pet')}
          title="Hide floating cat"
          aria-label="Hide floating cat"
          className="p-1.5 rounded-lg bg-[#2A2420]/80 text-white hover:bg-[#DF5D34] transition-colors cursor-pointer"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Dramatic Focus Guard Swat Banner right on Desktop */}
      {isSwatting && swatTarget && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-[#DF5D34] text-white px-3.5 py-2 text-xs font-bold shadow-xl border border-white/30 whitespace-nowrap animate-bap-burst">
          Bap! Closed {swatTarget}
        </div>
      )}

      {/* Floating Cat + Live Typing Keyboard + Cursor-Tracking Mouse + Clock */}
      <div className="w-[440px] flex justify-center origin-bottom scale-[0.76] mb-1.5 pet-no-drag">
        <CatStage
          style={petState.style}
          timerSeconds={petState.timerSeconds}
          timerRunning={petState.timerRunning}
          onToggleTimer={handleToggleTimer}
          onAdjustMinutes={() => {}}
          lastKey={lastKey}
          lastKeySide={lastKeySide}
          keyTick={keyTick}
          isPatting={isPatting}
          onPatStart={handlePatStart}
          onPatEnd={handlePatEnd}
          eyeTracking={true}
          typingAnimation={true}
          isSwatting={isSwatting}
          swatDomain={swatTarget}
          isNapping={isNapping}
          showStickyNote={Boolean(activeTask)}
          activeTask={activeTask}
          pendingTasks={[]}
          promptingTask={false}
          onDismissPrompt={() => {}}
          onSelectTask={() => {}}
          onCompleteTask={() => void window.purrdeskDesktop?.sendPetAction('complete-task')}
          onAddTask={() => {}}
          onVirtualKeyPress={handleVirtualKey}
          externalCursor={externalCursor}
          onMouseClick={handleMouseClick}
          compact
        />
      </div>
    </div>
  );
}
