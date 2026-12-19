import { useEffect, useState } from 'react';
import {
  Check,
  Coffee,
  Download,
  FileText,
  Globe,
  Keyboard,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import { SAMPLE_SITES, THEMES, WALLPAPERS, WALLPAPER_URL } from '../data/catalog';
import { downloadBrowserExtensionZip } from '../utils/extensionBundle';
import type {
  AppSettings,
  AppTab,
  CatStyle,
  ThemeId,
  TimerMode,
  TodoTask,
} from '../types/mokataps';
import type { FlowState } from '../utils/focusMl';
import { formatTimer, isBlockedDomain } from '../utils/logic';
import { CatStage } from './CatStage';
import { TodoPanel } from './TodoPanel';

interface DeskViewProps {
  style: CatStyle;
  settings: AppSettings;
  timerMode: TimerMode;
  timerSeconds: number;
  timerRunning: boolean;
  onSetTimerMode: (mode: TimerMode) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onSaveStopwatch: () => void;
  onAdjustMinutes: (delta: number) => void;
  onSetMinutes: (mins: number) => void;
  onStartNapBreak: () => void;
  lastKey: string | null;
  lastKeySide: 'left' | 'right' | null;
  keyTick: number;
  keystrokesToday: number;
  tabsSwattedToday: number;
  flowState: { state: FlowState; label: string; cadenceKpm: number; guidance: string };
  isPatting: boolean;
  onPatStart: () => void;
  onPatEnd: () => void;
  isSwatting: boolean;
  swatDomain: string | null;
  onAttemptSite: (domain: string) => boolean;
  tasks: TodoTask[];
  activeTaskId: string | null;
  promptingTask: boolean;
  onDismissPrompt: () => void;
  onSelectActiveTask: (id: string) => void;
  onToggleDoneTask: (id: string) => void;
  onAddTask: (title: string) => void;
  onDeleteTask: (id: string) => void;
  onClearActiveTask: () => void;
  onVirtualKeyPress: (key: string) => void;
  onNavigate: (tab: AppTab) => void;
  onSelectTheme: (theme: ThemeId) => void;
  activeSoundCount: number;
}

export function DeskView({
  style,
  settings,
  timerMode,
  timerSeconds,
  timerRunning,
  onSetTimerMode,
  onToggleTimer,
  onResetTimer,
  onSaveStopwatch,
  onAdjustMinutes,
  onSetMinutes,
  onStartNapBreak,
  lastKey,
  lastKeySide,
  keyTick,
  keystrokesToday,
  tabsSwattedToday,
  flowState,
  isPatting,
  onPatStart,
  onPatEnd,
  isSwatting,
  swatDomain,
  onAttemptSite,
  tasks,
  activeTaskId,
  promptingTask,
  onDismissPrompt,
  onSelectActiveTask,
  onToggleDoneTask,
  onAddTask,
  onDeleteTask,
  onClearActiveTask,
  onVirtualKeyPress,
  onNavigate,
  onSelectTheme,
  activeSoundCount,
}: DeskViewProps) {
  const [desktopClock, setDesktopClock] = useState('');
  const [browserOpen, setBrowserOpen] = useState(false);
  const [openSite, setOpenSite] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalText, setJournalText] = useState('Deep work, one paw at a time.');
  const [lastBlockedMsg, setLastBlockedMsg] = useState<string | null>(null);
  const [typingFocused, setTypingFocused] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setDesktopClock(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  const wallpaperObj = WALLPAPERS.find((w) => w.id === settings.wallpaper) ?? WALLPAPERS[0];
  const isImageWallpaper = settings.wallpaper === 'sunset-dunes';
  const isDarkWallpaper = settings.wallpaper === 'twilight-slate';

  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.done) ?? null;
  const pendingTasks = tasks.filter((t) => !t.done);

  const handleOpenSite = (domain: string) => {
    setBrowserOpen(true);
    setReaderOpen(false);
    const blocked = onAttemptSite(domain);
    if (blocked) {
      setOpenSite(null);
      setLastBlockedMsg(`Bap! PurrDesk closed ${domain} so you can stay focused.`);
      window.setTimeout(() => setLastBlockedMsg(null), 3200);
    } else {
      setOpenSite(domain);
      setLastBlockedMsg(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Compact headline matching warm editorial voice */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-ink leading-tight">
            The cat that{' '}
            <span className="text-accent underline decoration-[#F4B45C] decoration-[3px] underline-offset-4">
              keeps you focused.
            </span>
          </h1>
          <p className="text-xs sm:text-base text-ink-soft mt-1.5 sm:mt-2 max-w-2xl">
            Type to tap along, hold the cat to pat it, tap the clock to start focus, and let Focus Shield swat distracting tabs &amp; apps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] sm:text-xs text-ink-muted tabular-nums shrink-0">
          <span>{keystrokesToday} taps today</span>
          <span aria-hidden="true">·</span>
          <span>{tabsSwattedToday} swatted</span>
          <span aria-hidden="true">·</span>
          <span>{flowState.label}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <div className="flex items-center gap-2 sm:gap-1.5" role="group" aria-label="Quick theme switcher">
            {THEMES.map((t) => {
              const active = (settings.theme ?? 'warm-cream') === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTheme(t.id)}
                  aria-label={`Switch to ${t.name} theme`}
                  aria-pressed={active}
                  title={t.name}
                  className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border transition-transform cursor-pointer ${
                    active ? 'scale-120 border-ink ring-1 ring-ink/30' : 'border-black/20 hover:scale-110'
                  }`}
                  style={{ background: `linear-gradient(135deg, ${t.canvas} 45%, ${t.accent} 45%)` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-column workspace: Desktop Cat Stage + To-Do & Timer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        {/* Left: Interactive Desktop Window */}
        <div className="xl:col-span-8 flex flex-col gap-3">
          <div className="relative rounded-2xl overflow-hidden border border-warm shadow-lg flex-1 min-h-[340px] sm:min-h-[490px] flex flex-col bg-[#E8C5A5]">
            {/* Wallpaper Layer */}
            {isImageWallpaper ? (
              <img
                src={WALLPAPER_URL}
                alt="Warm desert sunset dunes desktop wallpaper"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: wallpaperObj.preview }}
              />
            )}

            {/* macOS-style top menu bar */}
            <div className="relative z-20 flex items-center justify-between px-4 py-1.5 bg-surface/85 backdrop-blur-md border-b border-ink/10 text-xs text-ink">
              <div className="flex items-center gap-4 font-semibold overflow-hidden">
                <span className="font-display font-bold whitespace-nowrap">PurrDesk</span>
                <span className="hidden sm:inline font-medium text-ink-soft">File</span>
                <span className="hidden sm:inline font-medium text-ink-soft">Edit</span>
                <span className="hidden sm:inline font-medium text-ink-soft">View</span>
                <span className="hidden sm:inline font-medium text-ink-soft">Focus</span>
              </div>
              <div className="flex items-center gap-3 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                <span className="text-accent">{formatTimer(timerSeconds)}</span>
                <span className="text-ink-soft font-sans">{desktopClock || '9:00 AM'}</span>
              </div>
            </div>

            {/* Desktop Stage Canvas */}
            <div className="relative z-10 flex-1 flex items-end justify-center px-2 sm:px-8 pt-4 sm:pt-6 pb-16 sm:pb-20">
              {/* Desktop right-side icons */}
              <div className="hidden sm:flex flex-col gap-3.5 absolute top-5 right-5 z-20">
                <button
                  type="button"
                  onClick={() => {
                    setReaderOpen(true);
                    setBrowserOpen(false);
                  }}
                  className="flex flex-col items-center gap-1 group cursor-pointer"
                  aria-label="Open Biology_Ch4.pdf reader"
                >
                  <span className="w-11 h-11 rounded-xl bg-surface/95 border border-warm shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                    <FileText className="w-5 h-5 text-accent" />
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-1.5 rounded ${
                      isDarkWallpaper ? 'text-white' : 'text-ink bg-surface/75'
                    }`}
                  >
                    Biology_Ch4.pdf
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBrowserOpen(true);
                    setReaderOpen(false);
                  }}
                  className="flex flex-col items-center gap-1 group cursor-pointer"
                  aria-label="Open Focus Guard browser"
                >
                  <span className="w-11 h-11 rounded-xl bg-surface/95 border border-warm shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Globe className="w-5 h-5 text-[#3B82A6]" />
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-1.5 rounded ${
                      isDarkWallpaper ? 'text-white' : 'text-ink bg-surface/75'
                    }`}
                  >
                    Browser
                  </span>
                </button>
              </div>

              {/* Optional simulated Reader Window */}
              {readerOpen && (
                <div
                  role="dialog"
                  aria-label="Biology_Ch4.pdf reader"
                  className="absolute top-5 left-5 z-30 w-[290px] sm:w-[340px] rounded-xl bg-surface/95 backdrop-blur-md border border-warm shadow-xl overflow-hidden"
                >
                  <div className="flex items-center justify-between px-3 py-2 bg-soft border-b border-warm">
                    <span className="text-xs font-bold text-ink">Biology_Ch4.pdf</span>
                    <button
                      type="button"
                      onClick={() => setReaderOpen(false)}
                      aria-label="Close PDF reader"
                      className="p-1 rounded hover:bg-deep text-ink-soft cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-4 text-left space-y-2">
                    <h3 className="font-display text-sm font-semibold text-ink">
                      Cell Structure and Function
                    </h3>
                    <p className="text-xs text-ink-soft leading-relaxed">
                      Every cell maintains a balanced internal environment through selective membrane transport, energy conversion, and quiet steady focus—just like a good desk cat.
                    </p>
                  </div>
                </div>
              )}

              {/* Live Typing Buddy Scratchpad (Deep Work Journal) */}
              {journalOpen && (
                <div
                  role="dialog"
                  aria-label="Deep Work Journal typing buddy"
                  className="absolute top-4 left-3 sm:left-6 z-30 w-[calc(100%-1.5rem)] max-w-[330px] rounded-xl bg-[#1E1D1B]/95 text-[#F6EFE6] backdrop-blur-md border border-white/15 shadow-2xl overflow-hidden"
                >
                  <div className="flex items-center justify-between px-3 py-2 bg-white/5 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
                      </div>
                      <span className="text-[11px] font-semibold text-[#EAE0D5]">Deep Work Journal</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setJournalOpen(false)}
                      aria-label="Close Deep Work Journal"
                      className="p-1 rounded hover:bg-white/10 text-[#C8BEB3] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3 space-y-2 text-left">
                    <textarea
                      value={journalText}
                      onChange={(e) => setJournalText(e.target.value)}
                      onKeyDown={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key.length === 1 || e.key === ' ')) {
                          onVirtualKeyPress(e.key);
                        }
                      }}
                      rows={4}
                      placeholder="Type here — your cat taps along privately..."
                      aria-label="Deep Work Journal editor"
                      className="w-full resize-none rounded-lg bg-transparent text-sm leading-relaxed text-[#F6EFE6] placeholder:text-[#8E8479] focus:outline-none"
                    />
                    <div className="flex items-center justify-between text-[10px] text-[#A89E93] border-t border-white/10 pt-1.5">
                      <span>Paw taps along live</span>
                      <span>Never saved or read</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Focus Guard Interactive Mini Browser Window */}
              {browserOpen && (
                <div
                  role="dialog"
                  aria-label="Focus Guard browser simulator"
                  className="absolute top-5 left-4 sm:left-6 z-30 w-[calc(100%-2rem)] max-w-[360px] rounded-xl bg-surface/95 backdrop-blur-md border border-warm shadow-xl overflow-hidden"
                >
                  <div className="flex items-center justify-between px-3 py-2 bg-soft border-b border-warm">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                      {settings.focusGuardEnabled ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#4D7F58]" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-ink-muted" />
                      )}
                      <span>Focus Guard Browser</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBrowserOpen(false)}
                      aria-label="Close Focus Guard browser"
                      className="p-1 rounded hover:bg-deep text-ink-soft cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-3.5 space-y-3 text-left">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-soft">
                      <span>
                        {timerRunning && settings.focusGuardEnabled
                          ? `Shield ON · ${settings.blockedSites.length} sites · ${settings.blockedApps.length} apps`
                          : settings.focusGuardEnabled
                            ? `Ready · ${settings.blockedSites.length} sites · ${settings.blockedApps.length} apps`
                            : 'Focus Shield is off'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('settings')}
                        className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer shrink-0"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Edit
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {SAMPLE_SITES.map((site) => {
                        const isDistracting = isBlockedDomain(site.domain, settings.blockedSites);
                        return (
                          <button
                            key={site.domain}
                            type="button"
                            onClick={() => handleOpenSite(site.domain)}
                            className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                              isDistracting
                                ? 'bg-accent-soft border-accent-border text-ink hover:bg-accent-soft'
                                : 'bg-surface border-warm text-ink hover:bg-soft'
                            }`}
                          >
                            <span className="block font-bold truncate">{site.title}</span>
                            <span className="block text-[10px] text-ink-muted truncate">
                              {isDistracting ? 'Blocked during focus' : site.note}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {lastBlockedMsg && (
                      <div className="px-3 py-2 rounded-lg bg-accent text-white text-xs font-semibold">
                        {lastBlockedMsg}
                      </div>
                    )}

                    {!lastBlockedMsg && openSite && (
                      <div className="px-3 py-2 rounded-lg bg-[#EDF5EF] border border-[#C6DFCB] text-[#2A4A31] text-xs font-semibold">
                        Opened {openSite}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void downloadBrowserExtensionZip(settings.blockedSites)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Chrome / Edge Blocker (.zip)
                    </button>
                  </div>
                </div>
              )}

              {/* The Centerpiece Cat Stage */}
              <div className="relative z-10 w-full flex justify-center">
                <CatStage
                  style={style}
                  timerSeconds={timerSeconds}
                  timerRunning={timerRunning}
                  onToggleTimer={onToggleTimer}
                  onAdjustMinutes={onAdjustMinutes}
                  lastKey={lastKey}
                  lastKeySide={lastKeySide}
                  keyTick={keyTick}
                  isPatting={isPatting}
                  onPatStart={onPatStart}
                  onPatEnd={onPatEnd}
                  eyeTracking={settings.eyeTracking}
                  typingAnimation={settings.typingAnimation}
                  isSwatting={isSwatting}
                  swatDomain={swatDomain}
                  isNapping={(timerMode === 'short-break' || timerMode === 'long-break') && timerRunning}
                  showStickyNote={settings.showStickyNote}
                  activeTask={activeTask}
                  pendingTasks={pendingTasks}
                  promptingTask={promptingTask}
                  onDismissPrompt={onDismissPrompt}
                  onSelectTask={onSelectActiveTask}
                  onCompleteTask={onToggleDoneTask}
                  onAddTask={onAddTask}
                  onVirtualKeyPress={onVirtualKeyPress}
                  showInteractiveHints
                />
              </div>
            </div>

            {/* Bottom macOS-style Dock */}
            <nav
              aria-label="Desktop dock"
              className="relative z-20 mx-auto mb-3 px-3 py-1.5 rounded-2xl bg-surface/85 backdrop-blur-md border border-ink/10 shadow-md flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => {
                  setBrowserOpen((v) => !v);
                  setReaderOpen(false);
                  setJournalOpen(false);
                }}
                aria-label="Toggle Focus Guard browser"
                className="flex flex-col items-center px-2.5 py-1 rounded-xl hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <Globe className="w-5 h-5 text-[#3B82A6]" />
                <span className="text-[10px] font-semibold text-ink">Browser</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setJournalOpen((v) => !v);
                  setBrowserOpen(false);
                  setReaderOpen(false);
                }}
                aria-label="Toggle Deep Work Journal"
                className="flex flex-col items-center px-2.5 py-1 rounded-xl hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <PenLine className="w-5 h-5 text-[#4A8258]" />
                <span className="text-[10px] font-semibold text-ink">Journal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReaderOpen((v) => !v);
                  setBrowserOpen(false);
                  setJournalOpen(false);
                }}
                aria-label="Toggle study reader"
                className="flex flex-col items-center px-2.5 py-1 rounded-xl hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <FileText className="w-5 h-5 text-accent" />
                <span className="text-[10px] font-semibold text-ink">Reader</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sounds')}
                aria-label="Open background sounds"
                className="flex flex-col items-center px-2.5 py-1 rounded-xl hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <Volume2 className={`w-5 h-5 ${activeSoundCount > 0 ? 'text-accent' : 'text-ink-soft'}`} />
                <span className="text-[10px] font-semibold text-ink">Sounds</span>
              </button>
              <button
                type="button"
                onClick={onStartNapBreak}
                aria-label="Take a nap break"
                className="flex flex-col items-center px-2.5 py-1 rounded-xl hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <Coffee className="w-5 h-5 text-[#7B5A40]" />
                <span className="text-[10px] font-semibold text-ink">Nap</span>
              </button>
            </nav>
          </div>

          {/* Interactive Focus Timer / Stopwatch & Typing Play Bar */}
          <div className="bg-surface rounded-2xl border border-warm p-3 sm:px-4 sm:py-3.5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-xl bg-soft">
              {([
                { id: 'focus', label: 'Focus' },
                { id: 'short-break', label: 'Short' },
                { id: 'long-break', label: 'Long' },
                { id: 'stopwatch', label: 'Stopwatch' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetTimerMode(m.id)}
                  className={`px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    timerMode === m.id
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2">
              {timerMode === 'stopwatch' ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-ink-soft px-2.5 py-1.5 rounded-lg bg-canvas">
                    Count up · {formatTimer(timerSeconds)}
                  </span>
                  {timerSeconds >= 60 && (
                    <button
                      type="button"
                      onClick={onSaveStopwatch}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-soft border border-accent-border text-xs font-semibold text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Save session
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1 sm:gap-1.5">
                  {([15, 25, 45, 60] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onSetMinutes(mins)}
                      className="px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-mono-tabular font-semibold bg-canvas hover:bg-deep text-ink-soft transition-colors cursor-pointer"
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {timerRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Reset timer"
                  className="p-2 rounded-xl bg-soft text-ink-soft hover:text-ink transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTypingFocused(true);
                onVirtualKeyPress('a');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas border border-warm text-xs font-semibold text-ink-soft hover:text-ink transition-colors cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5 text-accent" />
              {typingFocused ? 'Typing live — press any key' : 'Click here, then type to play'}
            </button>
          </div>
        </div>

        {/* Right: Docked To-Do List */}
        <div className="xl:col-span-4">
          <TodoPanel
            tasks={tasks}
            activeTaskId={activeTaskId}
            onSelectActive={onSelectActiveTask}
            onToggleDone={onToggleDoneTask}
            onAddTask={onAddTask}
            onDeleteTask={onDeleteTask}
            onClearActive={onClearActiveTask}
          />
        </div>
      </div>
    </div>
  );
}
