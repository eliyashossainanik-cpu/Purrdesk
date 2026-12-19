import { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { CLOCK_THEMES, COATS, KEYBOARD_THEMES, MOUSE_THEMES } from '../data/catalog';
import type { CatStyle, TodoTask } from '../types/mokataps';
import { formatTimer } from '../utils/logic';
import { GlassesOverlay, HatOverlay, NeckOverlay } from './AccessorySvg';

interface CatStageProps {
  style: CatStyle;
  timerSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onAdjustMinutes: (delta: number) => void;
  lastKey: string | null;
  lastKeySide: 'left' | 'right' | null;
  keyTick: number;
  isPatting: boolean;
  onPatStart: () => void;
  onPatEnd: () => void;
  eyeTracking: boolean;
  typingAnimation: boolean;
  isSwatting: boolean;
  swatDomain: string | null;
  isNapping: boolean;
  showStickyNote: boolean;
  activeTask: TodoTask | null;
  pendingTasks: TodoTask[];
  promptingTask: boolean;
  onDismissPrompt: () => void;
  onSelectTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onAddTask: (title: string) => void;
  onVirtualKeyPress?: (key: string) => void;
  externalCursor?: { x: number; y: number } | null;
  onMouseClick?: () => void;
  compact?: boolean;
  showInteractiveHints?: boolean;
}

const KEY_ROWS = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'],
];

export function CatStage({
  style,
  timerSeconds,
  timerRunning,
  onToggleTimer,
  onAdjustMinutes,
  lastKey,
  lastKeySide,
  keyTick,
  isPatting,
  onPatStart,
  onPatEnd,
  eyeTracking,
  typingAnimation,
  isSwatting,
  swatDomain,
  isNapping,
  showStickyNote,
  activeTask,
  pendingTasks,
  promptingTask,
  onDismissPrompt,
  onSelectTask,
  onCompleteTask,
  onAddTask,
  onVirtualKeyPress,
  externalCursor = null,
  onMouseClick,
  compact = false,
  showInteractiveHints = false,
}: CatStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [mouseClicked, setMouseClicked] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [stickyOpen, setStickyOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [hearts, setHearts] = useState<number[]>([]);
  const [draggingClock, setDraggingClock] = useState(false);
  const dragStartY = useRef<number | null>(null);

  const coat = COATS.find((c) => c.id === style.coat) ?? COATS[0];
  const kb = KEYBOARD_THEMES.find((k) => k.id === style.keyboard) ?? KEYBOARD_THEMES[0];
  const mouse = MOUSE_THEMES.find((m) => m.id === style.mouse) ?? MOUSE_THEMES[0];
  const clock = CLOCK_THEMES.find((c) => c.id === style.clock) ?? CLOCK_THEMES[0];

  // Auto-open sticky picker when timer asks "Task?"
  useEffect(() => {
    if (promptingTask && showStickyNote) {
      setStickyOpen(true);
    }
  }, [promptingTask, showStickyNote]);

  // Natural blinking loop
  useEffect(() => {
    let timeoutId: number;
    const schedule = () => {
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => setBlinking(false), 150);
        schedule();
      }, 2800 + Math.random() * 3400);
    };
    schedule();
    return () => window.clearTimeout(timeoutId);
  }, []);

  // Mouse eye & mini-mouse tracking (local window pointermove)
  useEffect(() => {
    if (!eyeTracking || isNapping) {
      setPupilOffset({ x: 0, y: 0 });
      setMouseOffset({ x: 0, y: 0 });
      return;
    }
    const handleMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.38;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const max = 4.2;
      const nx = (dx / dist) * Math.min(1, dist / 180);
      const ny = (dy / dist) * Math.min(1, dist / 180);
      setPupilOffset({
        x: (dx / dist) * Math.min(max, dist / 45),
        y: (dy / dist) * Math.min(max, dist / 55),
      });
      setMouseOffset({ x: nx * 7.5, y: ny * 3.8 });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [eyeTracking, isNapping]);

  // Real system-wide Windows cursor tracking when passed by Electron floating pet overlay
  useEffect(() => {
    if (!externalCursor || !eyeTracking || isNapping) return;
    const clampedX = Math.max(-1, Math.min(1, externalCursor.x));
    const clampedY = Math.max(-1, Math.min(1, externalCursor.y));
    setPupilOffset({ x: clampedX * 4.2, y: clampedY * 3.6 });
    setMouseOffset({ x: clampedX * 8, y: clampedY * 4 });
  }, [externalCursor, eyeTracking, isNapping]);

  // Emit floating hearts while patting
  useEffect(() => {
    if (!isPatting) return;
    setHearts((prev) => [...prev.slice(-4), Date.now()]);
    const id = window.setInterval(() => {
      setHearts((prev) => [...prev.slice(-4), Date.now() + Math.random()]);
    }, 450);
    return () => window.clearInterval(id);
  }, [isPatting]);

  const handleClockWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    onAdjustMinutes(delta);
  };

  const handleClockPointerDown = (e: React.PointerEvent) => {
    dragStartY.current = e.clientY;
    setDraggingClock(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleClockPointerMove = (e: React.PointerEvent) => {
    if (!draggingClock || dragStartY.current === null) return;
    const diff = dragStartY.current - e.clientY;
    if (Math.abs(diff) >= 16) {
      onAdjustMinutes(diff > 0 ? 1 : -1);
      dragStartY.current = e.clientY;
    }
  };

  const handleClockPointerUp = (e: React.PointerEvent) => {
    if (draggingClock) {
      setDraggingClock(false);
      dragStartY.current = null;
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    }
  };

  const submitStickyTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setNewTaskTitle('');
    setStickyOpen(false);
    onDismissPrompt();
  };

  const activeUpper = lastKey ? lastKey.toUpperCase() : null;
  const eyesClosed = isPatting || blinking || isNapping;

  return (
    <div
      ref={containerRef}
      className={`relative select-none flex items-end justify-center ${
        compact ? 'w-[340px] max-w-full' : 'w-[470px] max-w-full'
      }`}
    >
      {/* Floating Hearts when patting */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-30 flex gap-3">
        {hearts.map((id, idx) => (
          <svg
            key={id}
            viewBox="0 0 24 24"
            className="w-7 h-7 animate-heart-float drop-shadow-sm"
            style={{ marginLeft: idx % 2 === 0 ? -18 : 16 }}
            aria-hidden="true"
          >
            <path
              d="M12 20.5s-7-4.5-9-9C1.6 8.3 3.7 5 7 5c2 0 3.5 1.1 5 2.8C13.5 6.1 15 5 17 5c3.3 0 5.4 3.3 4 6.5-2 4.5-9 9-9 9z"
              fill="#EE5B6A"
            />
          </svg>
        ))}
      </div>

      {/* Floating Key Pop indicator */}
      {typingAnimation && lastKey && keyTick > 0 && !isNapping && (
        <div
          key={keyTick}
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-md bg-surface/95 text-ink font-mono text-xs font-semibold shadow-sm border border-warm animate-key-pop"
          aria-hidden="true"
        >
          {lastKey === ' ' ? 'SPACE' : lastKey.toUpperCase()}
        </div>
      )}

      {/* Focus Guard Swat Paw Animation */}
      {isSwatting && (
        <div className="pointer-events-none absolute -top-4 right-2 z-40 flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-accent text-white font-display font-semibold text-sm shadow-md animate-bap-burst">
            Bap! {swatDomain ? `${swatDomain} closed` : 'Tab closed'}
          </div>
          <svg viewBox="0 0 70 70" className="w-16 h-16 animate-swat-bap" aria-hidden="true">
            <ellipse cx="35" cy="40" rx="18" ry="22" fill={coat.body} stroke={coat.outline} strokeWidth="3" />
            <ellipse cx="35" cy="36" rx="8" ry="7" fill={coat.pawPad} />
            <circle cx="24" cy="24" r="4.5" fill={coat.pawPad} />
            <circle cx="35" cy="21" r="4.5" fill={coat.pawPad} />
            <circle cx="46" cy="24" r="4.5" fill={coat.pawPad} />
          </svg>
        </div>
      )}

      {/* Yellow Sticky Note right next to cat */}
      {showStickyNote && !isNapping && (
        <div className={`absolute z-30 ${compact ? '-top-2 right-0' : 'top-4 -right-2 sm:-right-8'}`}>
          <button
            type="button"
            onClick={() => setStickyOpen((v) => !v)}
            aria-label={activeTask ? `Sticky note: ${activeTask.title}` : 'Sticky note: Pick a task'}
            className="group relative w-28 sm:w-32 min-h-[82px] bg-[#FFF099] hover:bg-[#FFEE82] text-[#2A2420] rounded-sm p-2.5 text-left shadow-md border border-[#E6D164] transition-transform duration-150 rotate-[3deg] hover:rotate-0 hover:-translate-y-0.5 cursor-pointer"
          >
            {/* Tape strip */}
            <span
              className="absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3.5 bg-canvas/80 border border-[#E0D4B4]/70 rounded-[1px]"
              aria-hidden="true"
            />
            <span className="block text-[10px] font-semibold tracking-wide text-[#7E6B1F] mb-1">
              {promptingTask ? 'Task?' : 'Working on'}
            </span>
            <span className="block text-xs font-bold leading-snug line-clamp-3">
              {activeTask ? activeTask.title : 'Pick a task…'}
            </span>
          </button>

          {stickyOpen && (
            <div
              className="absolute right-0 mt-2 w-64 rounded-xl bg-surface border border-warm shadow-xl p-3 z-50 text-left"
              role="dialog"
              aria-label="Sticky note task picker"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-sm font-semibold text-ink">
                  {promptingTask ? 'What are you working on?' : 'Active task'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStickyOpen(false);
                    onDismissPrompt();
                  }}
                  aria-label="Close sticky note menu"
                  className="p-1 rounded-md text-ink-muted hover:bg-soft cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeTask && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FFF6BD] border border-[#E8D56E] mb-2">
                  <span className="text-xs font-bold text-[#2A2420] truncate">{activeTask.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteTask(activeTask.id);
                      setStickyOpen(false);
                    }}
                    aria-label={`Complete '${activeTask.title}'`}
                    className="shrink-0 p-1 rounded-md bg-accent text-white hover:bg-accent-hover cursor-pointer"
                    title="Mark done"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {pendingTasks.filter((t) => t.id !== activeTask?.id).length > 0 && (
                <div className="space-y-1 mb-2 max-h-32 overflow-y-auto">
                  {pendingTasks
                    .filter((t) => t.id !== activeTask?.id)
                    .map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => {
                          onSelectTask(task.id);
                          setStickyOpen(false);
                          onDismissPrompt();
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink hover:bg-soft transition-colors truncate cursor-pointer"
                      >
                        {task.title}
                      </button>
                    ))}
                </div>
              )}

              <form onSubmit={submitStickyTask} className="flex gap-1.5">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Or type a new one…"
                  aria-label="New task for sticky note"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-warm bg-canvas text-ink placeholder:text-ink-muted"
                />
                <button
                  type="submit"
                  aria-label="Add task"
                  className="px-2 py-1.5 rounded-lg bg-ink text-canvas hover:bg-accent hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Main Cat + Desk Hardware Stage */}
      <div className="relative w-full">
        {isNapping ? (
          /* Cozy Basket Nap Cat */
          <div className="flex flex-col items-center pt-6 pb-2">
            <div className="relative w-64 h-48">
              <div className="absolute -top-2 right-10 font-display font-bold text-[#DF5D34] text-lg animate-zzz-float">
                Zzz
              </div>
              <div
                className="absolute top-2 right-4 font-display font-bold text-[#2A2420]/70 text-sm animate-zzz-float"
                style={{ animationDelay: '0.9s' }}
              >
                z
              </div>
              <svg viewBox="0 0 260 190" className="w-full h-full overflow-visible" aria-label={`${coat.name} cat napping in a basket`}>
                {/* Woven basket back */}
                <ellipse cx="130" cy="126" rx="108" ry="44" fill="#C49A6C" stroke="#7A5633" strokeWidth="3" />
                {/* Soft cushion inside */}
                <ellipse cx="130" cy="122" rx="94" ry="34" fill="#FBF6EE" stroke="#D9CBB8" strokeWidth="2" />
                {/* Curled cat body */}
                <g className="animate-cat-breathe">
                  <ellipse cx="136" cy="116" rx="68" ry="34" fill={coat.body} stroke={coat.outline} strokeWidth="3" />
                  {coat.patchA && <ellipse cx="154" cy="108" rx="22" ry="16" fill={coat.patchA} />}
                  {coat.patchB && <ellipse cx="176" cy="120" rx="14" ry="11" fill={coat.patchB} />}
                  {/* Head */}
                  <ellipse cx="94" cy="106" rx="34" ry="27" fill={coat.body} stroke={coat.outline} strokeWidth="3" />
                  {/* Ears */}
                  <path d="M68 92 L62 66 L86 82 Z" fill={coat.points ?? coat.body} stroke={coat.outline} strokeWidth="2.8" strokeLinejoin="round" />
                  <path d="M104 82 L124 66 L120 92 Z" fill={coat.points ?? coat.body} stroke={coat.outline} strokeWidth="2.8" strokeLinejoin="round" />
                  {/* Sleeping curved eyes */}
                  <path d="M77 108 Q84 114 91 108" fill="none" stroke={coat.outline === '#C5BCB0' ? '#4A423A' : '#F4ECE2'} strokeWidth="2.6" strokeLinecap="round" />
                  <path d="M98 108 Q105 114 112 108" fill="none" stroke={coat.outline === '#C5BCB0' ? '#4A423A' : '#F4ECE2'} strokeWidth="2.6" strokeLinecap="round" />
                  {/* Tail curled */}
                  <path d="M196 122 Q204 142 162 138" fill="none" stroke={coat.points ?? coat.body} strokeWidth="14" strokeLinecap="round" />
                </g>
                {/* Basket front rim */}
                <path d="M22 122 Q130 166 238 122 L226 164 Q130 184 34 164 Z" fill="#B58759" stroke="#7A5633" strokeWidth="3" strokeLinejoin="round" />
                <path d="M40 144 Q130 174 220 144" fill="none" stroke="#8C623B" strokeWidth="2.2" strokeDasharray="8 6" />
              </svg>
            </div>
          </div>
        ) : (
          /* Active Desk Cat + Mechanical Keyboard + Mouse + LCD Clock */
          <div className="relative">
            {/* Main Cat SVG (press & hold to pat!) */}
            <svg
              viewBox="0 0 400 236"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`A ${coat.name} cat sitting at a mini keyboard and mouse. Press and hold to pat it.`}
            >
              {/* Soft ground shadow */}
              <ellipse cx="200" cy="218" rx="146" ry="12" fill="#2A2420" opacity="0.16" />

              {/* Animated Tail */}
              <g className="animate-tail-sway">
                <path
                  d="M270 198 C306 196, 326 168, 314 142 C309 132, 300 135, 302 146 C305 162, 294 182, 268 186 Z"
                  fill={coat.points ?? coat.body}
                  stroke={coat.outline}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {coat.fluffy && (
                  <path
                    d="M286 188 C312 182, 328 160, 318 139"
                    fill="none"
                    stroke={coat.body}
                    strokeWidth="12"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                )}
              </g>

              {/* Cat Clickable Body Group for Patting */}
              <g
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={onPatStart}
                onPointerUp={onPatEnd}
                onPointerLeave={onPatEnd}
                onPointerCancel={onPatEnd}
              >
                <g className="animate-cat-breathe">
                  {/* Body silhouette */}
                  <path
                    d="M138 202 C138 158, 152 132, 200 132 C248 132, 262 158, 262 202 Z"
                    fill={coat.body}
                    stroke={coat.outline}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />

                  {/* Fluffy chest ruff */}
                  {coat.fluffy && (
                    <path
                      d="M148 152 C134 156, 132 172, 146 178 C156 188, 174 186, 184 180 C196 190, 204 190, 216 180 C226 186, 244 188, 254 178 C268 172, 266 156, 252 152 Z"
                      fill={coat.belly}
                      stroke={coat.outline}
                      strokeWidth="2"
                    />
                  )}

                  {/* Tuxedo bib */}
                  {coat.tuxedoChest && (
                    <path d="M174 148 Q200 144 226 148 L216 198 H184 Z" fill="#F9F6F1" />
                  )}

                  {/* Belly/chest tint */}
                  {!coat.tuxedoChest && !coat.fluffy && (
                    <ellipse cx="200" cy="182" rx="34" ry="26" fill={coat.belly} opacity="0.55" />
                  )}

                  {/* Calico / Tortoiseshell body patches */}
                  {coat.patchA && <ellipse cx="164" cy="176" rx="22" ry="18" fill={coat.patchA} />}
                  {coat.patchB && <ellipse cx="234" cy="170" rx="20" ry="22" fill={coat.patchB} />}

                  {/* Tabby body stripes */}
                  {coat.stripes && (
                    <g stroke={coat.stripes} strokeWidth="5" strokeLinecap="round" opacity="0.72">
                      <path d="M148 166 Q160 163 166 170" fill="none" />
                      <path d="M146 182 Q158 179 164 186" fill="none" />
                      <path d="M252 166 Q240 163 234 170" fill="none" />
                      <path d="M254 182 Q242 179 236 186" fill="none" />
                    </g>
                  )}

                  {/* Left Ear (with subtle twitch) */}
                  <g className="animate-ear-twitch">
                    <path
                      d="M142 98 L138 48 L180 76 Z"
                      fill={coat.patchA ?? coat.points ?? coat.body}
                      stroke={coat.outline}
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <path d="M149 88 L146 60 L170 76 Z" fill={coat.innerEar} />
                  </g>

                  {/* Right Ear */}
                  <g>
                    <path
                      d="M258 98 L262 48 L220 76 Z"
                      fill={coat.patchB ?? coat.points ?? coat.body}
                      stroke={coat.outline}
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <path d="M251 88 L254 60 L230 76 Z" fill={coat.innerEar} />
                  </g>

                  {/* Head shape */}
                  <ellipse
                    cx="200"
                    cy="116"
                    rx={coat.fluffy ? 66 : 60}
                    ry={coat.fluffy ? 49 : 46}
                    fill={coat.body}
                    stroke={coat.outline}
                    strokeWidth="3"
                  />

                  {/* Fluffy cheek tufts */}
                  {coat.fluffy && (
                    <>
                      <path d="M138 118 L124 124 L139 130 L127 137 L146 140" fill={coat.body} stroke={coat.outline} strokeWidth="2.5" strokeLinejoin="round" />
                      <path d="M262 118 L276 124 L261 130 L273 137 L254 140" fill={coat.body} stroke={coat.outline} strokeWidth="2.5" strokeLinejoin="round" />
                    </>
                  )}

                  {/* Calico / Tortie head patches */}
                  {coat.patchA && <path d="M144 102 C152 72, 186 70, 186 106 C174 114, 152 114, 144 102 Z" fill={coat.patchA} />}
                  {coat.patchB && <path d="M214 78 C242 74, 258 94, 254 116 C236 118, 222 106, 214 78 Z" fill={coat.patchB} />}

                  {/* Siamese face mask */}
                  {coat.points && (
                    <ellipse cx="200" cy="126" rx="34" ry="26" fill={coat.points} opacity="0.88" />
                  )}

                  {/* Forehead Tabby 'M' stripes */}
                  {coat.stripes && (
                    <g stroke={coat.stripes} strokeWidth="3.8" strokeLinecap="round" fill="none" opacity="0.78">
                      <path d="M188 80 Q188 90 184 94" />
                      <path d="M200 76 V92" />
                      <path d="M212 80 Q212 90 216 94" />
                    </g>
                  )}

                  {/* Eyes */}
                  {eyesClosed ? (
                    <g>
                      {isPatting ? (
                        <>
                          {/* Happy curved eyes when patted */}
                          <path
                            d="M161 120 Q174 106 187 120"
                            fill="none"
                            stroke={coat.eyeIris}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M213 120 Q226 106 239 120"
                            fill="none"
                            stroke={coat.eyeIris}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                          />
                        </>
                      ) : (
                        <>
                          <path
                            d="M160 118 Q174 126 188 118"
                            fill="none"
                            stroke={coat.outline === '#C5BCB0' ? '#5A524A' : coat.eyeIris}
                            strokeWidth="4"
                            strokeLinecap="round"
                          />
                          <path
                            d="M212 118 Q226 126 240 118"
                            fill="none"
                            stroke={coat.outline === '#C5BCB0' ? '#5A524A' : coat.eyeIris}
                            strokeWidth="4"
                            strokeLinecap="round"
                          />
                        </>
                      )}
                    </g>
                  ) : (
                    <g>
                      {/* Big expressive irises (signature PurrDesk look!) */}
                      <ellipse cx="174" cy="117" rx="16.5" ry="15.5" fill={coat.eyeIris} stroke={coat.outline} strokeWidth="2.2" />
                      <ellipse cx="226" cy="117" rx="16.5" ry="15.5" fill={coat.eyeIris} stroke={coat.outline} strokeWidth="2.2" />
                      {/* Tracking pupils */}
                      <circle cx={174 + pupilOffset.x} cy={117 + pupilOffset.y} r="7.5" fill="#181513" />
                      <circle cx={226 + pupilOffset.x} cy={117 + pupilOffset.y} r="7.5" fill="#181513" />
                      {/* Glossy highlights */}
                      <circle cx={170 + pupilOffset.x * 0.5} cy={112 + pupilOffset.y * 0.5} r="3.4" fill="#FFFFFF" />
                      <circle cx={222 + pupilOffset.x * 0.5} cy={112 + pupilOffset.y * 0.5} r="3.4" fill="#FFFFFF" />
                    </g>
                  )}

                  {/* Rosy blush when patted */}
                  {isPatting && (
                    <>
                      <ellipse cx="152" cy="133" rx="10" ry="6" fill={coat.cheek} opacity="0.72" />
                      <ellipse cx="248" cy="133" rx="10" ry="6" fill={coat.cheek} opacity="0.72" />
                    </>
                  )}

                  {/* Cute nose & mouth */}
                  <polygon points="195,134 205,134 200,140" fill={coat.nose} />
                  <path
                    d="M192 142 Q196 146 200 140 Q204 146 208 142"
                    fill="none"
                    stroke={coat.body === '#1F1D1C' || coat.body === '#222124' || coat.body === '#2E241E' ? '#8C817A' : coat.outline}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />

                  {/* Subtle whiskers */}
                  <g stroke={coat.outline === '#C5BCB0' ? '#9B9084' : coat.outline} strokeWidth="1.6" strokeLinecap="round" opacity="0.45">
                    <line x1="146" y1="133" x2="122" y2="129" />
                    <line x1="147" y1="140" x2="124" y2="142" />
                    <line x1="254" y1="133" x2="278" y2="129" />
                    <line x1="253" y1="140" x2="276" y2="142" />
                  </g>

                  {/* Accessory Overlays */}
                  <NeckOverlay neck={style.neck} />
                  <GlassesOverlay glasses={style.glasses} />
                  <HatOverlay hat={style.hat} />

                  {/* Cute patting paw indicator when user presses & holds */}
                  {isPatting && (
                    <g transform="translate(216, 76)" className="animate-paw-press">
                      <circle cx="0" cy="0" r="13" fill="#FFFFFF" stroke="#2A2420" strokeWidth="2.2" />
                      <ellipse cx="0" cy="3" rx="5" ry="4" fill="#2A2420" />
                      <circle cx="-5" cy="-3" r="2.1" fill="#2A2420" />
                      <circle cx="-1.5" cy="-6" r="2" fill="#2A2420" />
                      <circle cx="2.5" cy="-5.8" r="2" fill="#2A2420" />
                      <circle cx="5.5" cy="-2.6" r="2" fill="#2A2420" />
                    </g>
                  )}
                </g>
              </g>

              {/* Little Mouse on pad (left side) — glides with cursor! */}
              <g
                transform="translate(54, 184)"
                className="cursor-pointer"
                onClick={() => {
                  setMouseClicked(true);
                  onMouseClick?.();
                  window.setTimeout(() => setMouseClicked(false), 180);
                }}
              >
                <ellipse cx="26" cy="24" rx="30" ry="13.5" fill={mouse.pad} stroke={mouse.accent} strokeWidth="2.2" />
                <g
                  style={{
                    transform: `translate(${mouseOffset.x.toFixed(1)}px, ${(mouseOffset.y + (mouseClicked ? 1.5 : 0)).toFixed(1)}px)`,
                    transition: 'transform 110ms ease-out',
                  }}
                >
                  <ellipse cx="26" cy="18" rx="13" ry="16" fill={mouse.body} stroke={mouse.accent} strokeWidth="2.2" />
                  <line x1="26" y1="3" x2="26" y2="14" stroke={mouse.accent} strokeWidth="1.8" />
                  <circle cx="26" cy="11" r="2.3" fill={mouseClicked ? '#DF5D34' : mouse.pad} />
                </g>
              </g>

              {/* Mini Mechanical Keyboard */}
              <g transform="translate(116, 184)">
                <rect
                  x="0"
                  y="0"
                  width="168"
                  height="38"
                  rx="7"
                  fill={kb.frame}
                  stroke={kb.border}
                  strokeWidth="2.8"
                />
                {KEY_ROWS.map((row, rowIdx) => {
                  const total = row.length;
                  const keyW = (152 - (total - 1) * 2) / total;
                  return row.map((label, colIdx) => {
                    const isPressed = typingAnimation && activeUpper === label;
                    const x = 8 + colIdx * (keyW + 2);
                    const y = 5 + rowIdx * 7.2;
                    return (
                      <rect
                        key={label}
                        x={x}
                        y={isPressed ? y + 1.4 : y}
                        width={keyW}
                        height={5.6}
                        rx="1.2"
                        fill={
                          isPressed
                            ? kb.accent
                            : colIdx === 0 || colIdx === total - 1
                              ? kb.modifier
                              : kb.keycap
                        }
                        className="cursor-pointer transition-colors duration-75"
                        onClick={() => onVirtualKeyPress?.(label.toLowerCase())}
                      />
                    );
                  });
                })}
                {/* Spacebar */}
                <rect
                  x="48"
                  y={lastKey === ' ' && typingAnimation ? 33 : 31.6}
                  width="72"
                  height="4.4"
                  rx="1.2"
                  fill={lastKey === ' ' && typingAnimation ? kb.accent : kb.modifier}
                  className="cursor-pointer"
                  onClick={() => onVirtualKeyPress?.(' ')}
                />
              </g>

              {/* Typing Paws resting on keyboard */}
              <g
                key={lastKeySide === 'left' ? `l-${keyTick}` : 'l-idle'}
                className={lastKeySide === 'left' && typingAnimation ? 'animate-paw-press' : ''}
              >
                <ellipse
                  cx="176"
                  cy="189"
                  rx="11"
                  ry="9.5"
                  fill={coat.tuxedoChest ? '#F9F6F1' : coat.points ?? coat.body}
                  stroke={coat.outline}
                  strokeWidth="2.5"
                />
                <circle cx="172" cy="191" r="2" fill={coat.pawPad} opacity="0.65" />
                <circle cx="176" cy="192.5" r="2" fill={coat.pawPad} opacity="0.65" />
                <circle cx="180" cy="191" r="2" fill={coat.pawPad} opacity="0.65" />
              </g>
              <g
                key={lastKeySide === 'right' ? `r-${keyTick}` : 'r-idle'}
                className={lastKeySide === 'right' && typingAnimation ? 'animate-paw-press' : ''}
              >
                <ellipse
                  cx="224"
                  cy="189"
                  rx="11"
                  ry="9.5"
                  fill={coat.tuxedoChest ? '#F9F6F1' : coat.points ?? coat.body}
                  stroke={coat.outline}
                  strokeWidth="2.5"
                />
                <circle cx="220" cy="191" r="2" fill={coat.pawPad} opacity="0.65" />
                <circle cx="224" cy="192.5" r="2" fill={coat.pawPad} opacity="0.65" />
                <circle cx="228" cy="191" r="2" fill={coat.pawPad} opacity="0.65" />
              </g>
            </svg>

            {/* Interactive Retro LCD Timer Clock (Right Side) */}
            <button
              type="button"
              onClick={onToggleTimer}
              onWheel={handleClockWheel}
              onPointerDown={handleClockPointerDown}
              onPointerMove={handleClockPointerMove}
              onPointerUp={handleClockPointerUp}
              aria-label={`${timerRunning ? 'Pause' : 'Start'} timer (${formatTimer(timerSeconds)}). Scroll or drag vertically to change minutes.`}
              title="Click to start/pause · Scroll or drag to adjust minutes"
              className={`absolute rounded-lg border-2 shadow-md transition-transform duration-150 cursor-pointer ${
                compact
                  ? '-right-1 -bottom-2 px-2 py-1 scale-[0.86] origin-bottom-right'
                  : 'right-1 sm:right-2 bottom-2 sm:bottom-3 px-2.5 py-1.5'
              } ${timerRunning ? 'scale-[1.03]' : 'hover:scale-[1.04]'}`}
              style={{
                backgroundColor: clock.body,
                borderColor: clock.border,
              }}
            >
              <div
                className={`rounded px-2 py-0.5 font-mono-tabular font-semibold tracking-tight leading-tight ${
                  timerSeconds >= 3600 ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                }`}
                style={{
                  backgroundColor: clock.screen,
                  color: clock.digit,
                }}
              >
                {formatTimer(timerSeconds)}
              </div>
              <div
                className="text-[9px] font-bold tracking-wide text-center mt-0.5 opacity-80"
                style={{ color: clock.digit === '#F4A261' ? '#EDE5DA' : '#524942' }}
              >
                {timerRunning ? 'RUNNING' : 'CLICK'}
              </div>
            </button>
          </div>
        )}
      </div>

      {showInteractiveHints && (
        <span className="sr-only">
          Hold the cat to pat it, press keyboard keys to type along, or click the clock to start your focus timer.
        </span>
      )}
    </div>
  );
}
