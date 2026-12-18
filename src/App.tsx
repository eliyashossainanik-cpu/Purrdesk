import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Coffee, Menu, Pause, Play, X } from 'lucide-react';
import { DeskView } from './components/DeskView';
import { DressUpView } from './components/DressUpView';
import { NapBreakOverlay } from './components/NapBreakOverlay';
import { SettingsView } from './components/SettingsView';
import { SoundsView } from './components/SoundsView';
import { StatsView } from './components/StatsView';
import { createDefaultState, SOUND_MIXES, THEMES } from './data/catalog';
import type {
  AppSettings,
  AppTab,
  CatStyle,
  KeySoundProfile,
  PersistedState,
  SoundId,
  TimerMode,
} from './types/mokataps';
import { audioEngine } from './utils/audio';
import {
  classifyTypingFlow,
  createSeedMlModel,
  getTimeBucket,
  updateFocusModel,
  type FocusMlModel,
} from './utils/focusMl';
import {
  addTaskItem,
  clampMinutes,
  completeTaskAndAdvance,
  computeStreak,
  formatTimer,
  getTodayDayKey,
  isBlockedDomain,
  loadPersisted,
  recordCompletedTaskStat,
  recordFocusMinutes,
  savePersisted,
} from './utils/logic';

const ML_STORAGE_KEY = 'purrdesk_ml_v1';

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'desk', label: 'Desk' },
  { id: 'dress-up', label: 'Dress Up' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'stats', label: 'Stats' },
  { id: 'settings', label: 'Settings' },
];

const LEFT_KEYS = new Set('qwertasdfgzxcvb`12345'.split(''));

function loadMlModel(): FocusMlModel {
  try {
    const raw = window.localStorage.getItem(ML_STORAGE_KEY);
    if (!raw) return createSeedMlModel();
    return JSON.parse(raw) as FocusMlModel;
  } catch {
    return createSeedMlModel();
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => {
    const defaults = createDefaultState();
    const loaded = loadPersisted(defaults);
    return {
      ...defaults,
      ...loaded,
      style: { ...defaults.style, ...(loaded.style ?? {}) },
      settings: {
        ...defaults.settings,
        ...(loaded.settings ?? {}),
        theme: loaded.settings?.theme ?? defaults.settings.theme,
      },
    };
  });
  const [mlModel, setMlModel] = useState<FocusMlModel>(() => loadMlModel());
  const [activeTab, setActiveTab] = useState<AppTab>('desk');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Runtime timer state
  const [timerSeconds, setTimerSeconds] = useState<number>(() => state.timerDurationSec);
  const [timerRunning, setTimerRunning] = useState(false);
  const [napOverlayVisible, setNapOverlayVisible] = useState(false);
  const [breakIdeaIndex, setBreakIdeaIndex] = useState(0);
  const [promptingTask, setPromptingTask] = useState(false);

  // Runtime cat interaction state
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [lastKeySide, setLastKeySide] = useState<'left' | 'right' | null>(null);
  const [keyTick, setKeyTick] = useState(0);
  const [isPatting, setIsPatting] = useState(false);
  const [isSwatting, setIsSwatting] = useState(false);
  const [swatDomain, setSwatDomain] = useState<string | null>(null);
  const [sessionSwats, setSessionSwats] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  // Keystroke timestamps kept strictly in memory (privacy-safe: NEVER stores typed text)
  const keyTimestampsRef = useRef<number[]>([]);
  const [flowTick, setFlowTick] = useState(0);
  const elapsedFocusSecRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Persist app state & ML model to localStorage
  useEffect(() => {
    savePersisted(state);
  }, [state]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ML_STORAGE_KEY, JSON.stringify(mlModel));
    } catch {
      // ignore storage errors
    }
  }, [mlModel]);

  // Apply selected theme to document root so all CSS tokens repaint live
  useEffect(() => {
    const activeThemeId = state.settings.theme ?? 'warm-cream';
    const spec = THEMES.find((t) => t.id === activeThemeId) ?? THEMES[0];
    const root = document.documentElement;
    root.setAttribute('data-theme', spec.id);
    root.style.colorScheme = spec.isDark ? 'dark' : 'light';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', spec.canvas);
    }
  }, [state.settings.theme]);

  // Connectivity status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Sync ambient Web Audio mixer
  useEffect(() => {
    audioEngine.syncAmbient(state.activeSounds, state.soundLevels, state.masterVolume);
  }, [state.activeSounds, state.soundLevels, state.masterVolume]);

  // Update browser tab title when timer runs
  useEffect(() => {
    if (timerRunning) {
      document.title = `${formatTimer(timerSeconds)} · PurrDesk`;
    } else {
      document.title = 'PurrDesk — Desktop Cat & Pomodoro Focus Timer';
    }
  }, [timerRunning, timerSeconds]);

  // Timer tick loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      if (state.timerMode === 'focus') {
        elapsedFocusSecRef.current += 1;
      }
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, state.timerMode]);

  // Handle session completion
  useEffect(() => {
    if (!timerRunning || timerSeconds > 0) return;

    setTimerRunning(false);
    audioEngine.playChime();

    if (state.timerMode === 'focus') {
      const completedMins = Math.max(1, Math.round(state.timerDurationSec / 60));
      const todayKey = getTodayDayKey();

      setState((prev) => {
        const nextWeek = recordFocusMinutes(prev.weekStats, todayKey, completedMins, true);
        return {
          ...prev,
          weekStats: nextWeek,
          streakDays: computeStreak(nextWeek, prev.streakDays),
        };
      });

      setMlModel((prev) =>
        updateFocusModel(prev, {
          bucket: getTimeBucket(),
          plannedMinutes: completedMins,
          completedMinutes: completedMins,
          swats: sessionSwats,
          mixId: state.activeMixId,
          completed: true,
        }),
      );

      setSessionSwats(0);
      elapsedFocusSecRef.current = 0;
      setBreakIdeaIndex((i) => i + 1);
      setNapOverlayVisible(true);

      const breakSec = state.settings.shortBreakMinutes * 60;
      setState((prev) => ({
        ...prev,
        timerMode: 'short-break',
        timerDurationSec: breakSec,
      }));
      setTimerSeconds(breakSec);
      if (state.settings.autoStartBreaks) {
        setTimerRunning(true);
      }
      showToast('Focus session complete! Time for a cozy nap break.');
    } else {
      const focusSec = state.settings.focusMinutes * 60;
      setState((prev) => ({
        ...prev,
        timerMode: 'focus',
        timerDurationSec: focusSec,
      }));
      setTimerSeconds(focusSec);
      setNapOverlayVisible(false);
      showToast('Break finished — ready for your next session.');
    }
  }, [
    timerRunning,
    timerSeconds,
    state.timerMode,
    state.timerDurationSec,
    state.settings.shortBreakMinutes,
    state.settings.focusMinutes,
    state.settings.autoStartBreaks,
    state.activeMixId,
    sessionSwats,
    showToast,
  ]);

  const registerKeyPress = useCallback(
    (key: string) => {
      const lower = key.toLowerCase();
      setLastKey(key === ' ' ? ' ' : lower.slice(0, 1));
      setLastKeySide(LEFT_KEYS.has(lower) ? 'left' : 'right');
      setKeyTick((t) => t + 1);

      // Update local rhythm window (timestamps only, zero content stored)
      const now = Date.now();
      keyTimestampsRef.current = [...keyTimestampsRef.current.slice(-24), now];
      setFlowTick((t) => t + 1);

      setState((prev) => ({
        ...prev,
        keystrokesToday: prev.keystrokesToday + 1,
      }));

      audioEngine.playKeyTap(state.settings.keySound, state.settings.keySoundVolume);
    },
    [state.settings.keySound, state.settings.keySoundVolume],
  );

  // Global keyboard typing buddy listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 || e.key === ' ') {
        registerKeyPress(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerKeyPress]);

  const flowState = useMemo(
    () => classifyTypingFlow(keyTimestampsRef.current, sessionSwats),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [flowTick, sessionSwats],
  );

  const handlePatStart = useCallback(() => {
    setIsPatting(true);
    if (state.settings.purrOnPat) {
      audioEngine.startPurr();
    }
  }, [state.settings.purrOnPat]);

  const handlePatEnd = useCallback(() => {
    setIsPatting(false);
    audioEngine.stopPurr();
  }, []);

  const handleToggleTimer = useCallback(() => {
    setTimerRunning((prev) => {
      const next = !prev;
      if (next && state.timerMode === 'focus') {
        const hasActive = state.tasks.some((t) => t.id === state.activeTaskId && !t.done);
        if (!hasActive && state.settings.showStickyNote) {
          setPromptingTask(true);
        }
      }
      return next;
    });
  }, [state.timerMode, state.tasks, state.activeTaskId, state.settings.showStickyNote]);

  const handleSetTimerMode = useCallback(
    (mode: TimerMode) => {
      setTimerRunning(false);
      const mins =
        mode === 'focus'
          ? state.settings.focusMinutes
          : mode === 'short-break'
            ? state.settings.shortBreakMinutes
            : state.settings.longBreakMinutes;
      const secs = mins * 60;
      setState((prev) => ({
        ...prev,
        timerMode: mode,
        timerDurationSec: secs,
      }));
      setTimerSeconds(secs);
      if (mode !== 'focus') {
        setBreakIdeaIndex((i) => i + 1);
      } else {
        setNapOverlayVisible(false);
      }
    },
    [state.settings.focusMinutes, state.settings.shortBreakMinutes, state.settings.longBreakMinutes],
  );

  const handleSetMinutes = useCallback((minutes: number) => {
    const safe = clampMinutes(minutes);
    const secs = safe * 60;
    setTimerRunning(false);
    setState((prev) => ({
      ...prev,
      timerMode: 'focus',
      timerDurationSec: secs,
      settings: { ...prev.settings, focusMinutes: safe },
    }));
    setTimerSeconds(secs);
    setNapOverlayVisible(false);
  }, []);

  const handleAdjustMinutes = useCallback(
    (delta: number) => {
      const nextMins = clampMinutes(Math.round(timerSeconds / 60) + delta);
      handleSetMinutes(nextMins);
    },
    [timerSeconds, handleSetMinutes],
  );

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerSeconds(state.timerDurationSec);
  }, [state.timerDurationSec]);

  const handleStartNapBreak = useCallback(() => {
    const secs = state.settings.shortBreakMinutes * 60;
    setState((prev) => ({
      ...prev,
      timerMode: 'short-break',
      timerDurationSec: secs,
    }));
    setTimerSeconds(secs);
    setTimerRunning(true);
    setBreakIdeaIndex((i) => i + 1);
    setNapOverlayVisible(true);
  }, [state.settings.shortBreakMinutes]);

  const handleAttemptSite = useCallback(
    (domain: string) => {
      const blocked =
        timerRunning &&
        state.timerMode === 'focus' &&
        state.settings.focusGuardEnabled &&
        isBlockedDomain(domain, state.settings.blockedSites);

      if (blocked) {
        setSwatDomain(domain);
        setIsSwatting(true);
        setSessionSwats((s) => s + 1);
        audioEngine.playSwatBap();
        setState((prev) => ({
          ...prev,
          tabsSwattedToday: prev.tabsSwattedToday + 1,
        }));
        window.setTimeout(() => {
          setIsSwatting(false);
          setSwatDomain(null);
        }, 1200);
        return true;
      }
      return false;
    },
    [timerRunning, state.timerMode, state.settings.focusGuardEnabled, state.settings.blockedSites],
  );

  const handleAddTask = useCallback((title: string) => {
    setState((prev) => {
      const res = addTaskItem(prev.tasks, prev.activeTaskId, title);
      return {
        ...prev,
        tasks: res.tasks,
        activeTaskId: res.activeTaskId,
      };
    });
  }, []);

  const handleToggleDoneTask = useCallback((id: string) => {
    setState((prev) => {
      const res = completeTaskAndAdvance(prev.tasks, prev.activeTaskId, id);
      const nextWeek = res.completedTitle
        ? recordCompletedTaskStat(prev.weekStats, getTodayDayKey(), res.completedTitle)
        : prev.weekStats;
      return {
        ...prev,
        tasks: res.tasks,
        activeTaskId: res.activeTaskId,
        weekStats: nextWeek,
      };
    });
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setState((prev) => {
      const nextTasks = prev.tasks.filter((t) => t.id !== id);
      const nextActive =
        prev.activeTaskId === id
          ? (nextTasks.find((t) => !t.done)?.id ?? null)
          : prev.activeTaskId;
      return {
        ...prev,
        tasks: nextTasks,
        activeTaskId: nextActive,
      };
    });
  }, []);

  const handleChangeStyle = useCallback((patch: Partial<CatStyle>) => {
    setState((prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleToggleSound = useCallback((id: SoundId) => {
    setState((prev) => {
      const exists = prev.activeSounds.includes(id);
      const nextSounds = exists
        ? prev.activeSounds.filter((s) => s !== id)
        : [...prev.activeSounds, id];
      return {
        ...prev,
        activeSounds: nextSounds,
        activeMixId: null,
      };
    });
  }, []);

  const handleSetSoundLevel = useCallback((id: SoundId, level: number) => {
    setState((prev) => ({
      ...prev,
      soundLevels: { ...prev.soundLevels, [id]: level },
    }));
  }, []);

  const handleApplyMix = useCallback((mixId: string) => {
    const mix = SOUND_MIXES.find((m) => m.id === mixId);
    if (!mix) return;
    setState((prev) => {
      const nextLevels = { ...prev.soundLevels };
      const nextActive: SoundId[] = [];
      for (const [key, val] of Object.entries(mix.sounds)) {
        nextLevels[key as SoundId] = val ?? 60;
        nextActive.push(key as SoundId);
      }
      return {
        ...prev,
        soundLevels: nextLevels,
        activeSounds: nextActive,
        activeMixId: mixId,
      };
    });
    showToast(`Playing ${mix.name}`);
  }, [showToast]);

  const handleResetAll = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    setMlModel(createSeedMlModel());
    setTimerRunning(false);
    setTimerSeconds(fresh.timerDurationSec);
    setNapOverlayVisible(false);
    showToast('Reset back to the starter desk.');
  }, [showToast]);

  const activeTask = state.tasks.find((t) => t.id === state.activeTaskId && !t.done) ?? null;
  const pendingTasks = state.tasks.filter((t) => !t.done);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-warm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('desk')}
            className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <img
              src="./icon.svg"
              alt=""
              className="w-7 h-7 rounded-lg"
              aria-hidden="true"
            />
            <span>PurrDesk</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-ink-soft"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-ink' : 'hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[2px] h-[2px] rounded-full bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTimer}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-canvas text-xs sm:text-sm font-semibold hover:bg-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {timerRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="font-mono-tabular">{formatTimer(timerSeconds)}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Focus</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-xl text-ink hover:bg-deep cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-warm bg-canvas px-4 py-3 flex flex-wrap gap-2"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-ink text-canvas'
                    : 'bg-surface text-ink-soft border border-warm'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'desk' && (
          <DeskView
            style={state.style}
            settings={state.settings}
            timerMode={state.timerMode}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            onSetTimerMode={handleSetTimerMode}
            onToggleTimer={handleToggleTimer}
            onResetTimer={handleResetTimer}
            onAdjustMinutes={handleAdjustMinutes}
            onSetMinutes={handleSetMinutes}
            onStartNapBreak={handleStartNapBreak}
            lastKey={lastKey}
            lastKeySide={lastKeySide}
            keyTick={keyTick}
            keystrokesToday={state.keystrokesToday}
            tabsSwattedToday={state.tabsSwattedToday}
            flowState={flowState}
            isPatting={isPatting}
            onPatStart={handlePatStart}
            onPatEnd={handlePatEnd}
            isSwatting={isSwatting}
            swatDomain={swatDomain}
            onAttemptSite={handleAttemptSite}
            tasks={state.tasks}
            activeTaskId={state.activeTaskId}
            promptingTask={promptingTask}
            onDismissPrompt={() => setPromptingTask(false)}
            onSelectActiveTask={(id) => {
              setState((prev) => ({ ...prev, activeTaskId: id }));
              setPromptingTask(false);
            }}
            onToggleDoneTask={handleToggleDoneTask}
            onAddTask={handleAddTask}
            onDeleteTask={handleDeleteTask}
            onClearActiveTask={() => setState((prev) => ({ ...prev, activeTaskId: null }))}
            onVirtualKeyPress={registerKeyPress}
            onNavigate={setActiveTab}
            onSelectTheme={(theme) => handleUpdateSettings({ theme })}
            activeSoundCount={state.activeSounds.length}
          />
        )}

        {activeTab === 'dress-up' && (
          <DressUpView
            style={state.style}
            onChangeStyle={handleChangeStyle}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            onToggleTimer={handleToggleTimer}
            onAdjustMinutes={handleAdjustMinutes}
            lastKey={lastKey}
            lastKeySide={lastKeySide}
            keyTick={keyTick}
            isPatting={isPatting}
            onPatStart={handlePatStart}
            onPatEnd={handlePatEnd}
            eyeTracking={state.settings.eyeTracking}
            typingAnimation={state.settings.typingAnimation}
            activeTask={activeTask}
            pendingTasks={pendingTasks}
            onSelectTask={(id) => setState((prev) => ({ ...prev, activeTaskId: id }))}
            onCompleteTask={handleToggleDoneTask}
            onAddTask={handleAddTask}
          />
        )}

        {activeTab === 'sounds' && (
          <SoundsView
            style={state.style}
            activeSounds={state.activeSounds}
            soundLevels={state.soundLevels}
            masterVolume={state.masterVolume}
            activeMixId={state.activeMixId}
            onToggleSound={handleToggleSound}
            onSetSoundLevel={handleSetSoundLevel}
            onApplyMix={handleApplyMix}
            onSetMasterVolume={(vol) => setState((prev) => ({ ...prev, masterVolume: vol }))}
            onStopAll={() => setState((prev) => ({ ...prev, activeSounds: [], activeMixId: null }))}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            onToggleTimer={handleToggleTimer}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            weekStats={state.weekStats}
            pendingTasksCount={pendingTasks.length}
            streakDays={state.streakDays}
            keystrokesToday={state.keystrokesToday}
            tabsSwattedToday={state.tabsSwattedToday}
            mlModel={mlModel}
            flowState={flowState}
            onApplyRecommendedMinutes={(mins) => {
              handleSetMinutes(mins);
              setActiveTab('desk');
              showToast(`Timer set to ${mins} minutes.`);
            }}
            onApplyRecommendedMix={(mixId) => {
              handleApplyMix(mixId);
              setActiveTab('sounds');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={state.settings}
            onUpdateSettings={handleUpdateSettings}
            onResetAll={handleResetAll}
            onPreviewKeySound={(profile: KeySoundProfile) =>
              audioEngine.playKeyTap(profile, state.settings.keySoundVolume)
            }
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-warm mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Stay focused. PurrDesk keeps watch.</span>
            <span aria-hidden="true">·</span>
            <span>
              Developed by{' '}
              <a
                href="https://eliyasha.netlify.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink hover:text-accent underline underline-offset-2 transition-colors"
              >
                Eliyas Hossain Anik
              </a>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>Works offline</span>
            <span aria-hidden="true">·</span>
            <span>Never reads what you type</span>
          </div>
        </div>
      </footer>

      {/* Nap Break Basket Overlay or Corner Card */}
      {napOverlayVisible && (
        <NapBreakOverlay
          mode={state.settings.breakDisplay}
          style={state.style}
          secondsLeft={timerSeconds}
          running={timerRunning}
          onToggle={() => setTimerRunning((v) => !v)}
          onSkipToFocus={() => {
            handleSetTimerMode('focus');
            setNapOverlayVisible(false);
          }}
          onDismiss={() => setNapOverlayVisible(false)}
          ideaIndex={breakIdeaIndex}
        />
      )}

      {/* Offline notification */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-ink text-canvas px-3.5 py-2 text-xs font-semibold shadow-lg"
        >
          <Coffee className="w-3.5 h-3.5 text-[#F4C54C]" />
          <span>Offline mode — running locally from cache.</span>
        </div>
      )}

      {/* Subtle Toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-ink text-canvas px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
