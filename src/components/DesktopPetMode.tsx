import { useEffect, useState } from 'react';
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
  theme: 'warm-cream',
  purrOnPat: true,
};

export function DesktopPetMode() {
  const [petState, setPetState] = useState<PetSyncPayload>(INITIAL_PET_STATE);
  const [isPatting, setIsPatting] = useState(false);
  const [isSwatting, setIsSwatting] = useState(false);
  const [swatTarget, setSwatTarget] = useState<string | null>(null);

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

    return () => {
      unsubState();
      unsubSwat();
      document.documentElement.removeAttribute('data-pet');
    };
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
    <div className="w-screen h-screen flex flex-col items-center justify-end pb-1 select-none overflow-hidden group relative pet-drag-region">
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

      {/* Floating Cat + Keyboard + Mouse + Clock + Sticky Note */}
      <div className="w-[440px] flex justify-center origin-bottom scale-[0.76] mb-1.5 pet-no-drag">
        <CatStage
          style={petState.style}
          timerSeconds={petState.timerSeconds}
          timerRunning={petState.timerRunning}
          onToggleTimer={handleToggleTimer}
          onAdjustMinutes={() => {}}
          lastKey={null}
          lastKeySide={null}
          keyTick={0}
          isPatting={isPatting}
          onPatStart={handlePatStart}
          onPatEnd={handlePatEnd}
          eyeTracking={true}
          typingAnimation={true}
          isSwatting={isSwatting}
          swatDomain={swatTarget}
          isNapping={petState.timerMode !== 'focus' && petState.timerRunning}
          showStickyNote={Boolean(activeTask)}
          activeTask={activeTask}
          pendingTasks={[]}
          promptingTask={false}
          onDismissPrompt={() => {}}
          onSelectTask={() => {}}
          onCompleteTask={() => void window.purrdeskDesktop?.sendPetAction('complete-task')}
          onAddTask={() => {}}
          compact
        />
      </div>
    </div>
  );
}
