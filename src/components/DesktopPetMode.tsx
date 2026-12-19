import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, EyeOff, GripHorizontal } from 'lucide-react';
import { DEFAULT_STYLE } from '../data/catalog';
import type { PetSyncPayload } from '../types/electron';
import { audioEngine } from '../utils/audio';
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
  const [swatLook, setSwatLook] = useState(false);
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
    const unsubSwat = api.onAppSwatted(() => {
      setSwatLook(true);
      audioEngine.playSwatBap();
      window.setTimeout(() => {
        setSwatLook(false);
      }, 760);
    });
    const unsubCursor = api.onCursorMove?.((pos) => {
      setExternalCursor(pos);
    });
    const unsubKeyTap = api.onGlobalKeyTap?.(({ side }) => {
      const pool = side === 'left' ? AMBIENT_LEFT_KEYS : AMBIENT_RIGHT_KEYS;
      const key = pool[Math.floor(Math.random() * pool.length)];
      setLastKey(key);
      setLastKeySide(side);
      setKeyTick((t) => t + 1);
    });

    const onLocalKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      setLastKey(k);
      setLastKeySide(AMBIENT_LEFT_KEYS.includes(k) ? 'left' : 'right');
      setKeyTick((t) => t + 1);
    };
    window.addEventListener('keydown', onLocalKeyDown);

    return () => {
      unsubState();
      unsubSwat();
      unsubCursor?.();
      unsubKeyTap?.();
      window.removeEventListener('keydown', onLocalKeyDown);
      document.documentElement.removeAttribute('data-pet');
    };
  }, []);

  const isNapping =
    (petState.timerMode === 'short-break' || petState.timerMode === 'long-break') &&
    petState.timerRunning;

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
          isSwatting={false}
          swatDomain={null}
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
          externalCursor={swatLook ? { x: -0.45, y: -0.9 } : externalCursor}
          onMouseClick={handleMouseClick}
          compact
        />
      </div>
    </div>
  );
}
