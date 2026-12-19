import { useState } from 'react';
import {
  ACCESSORY_CATEGORIES,
  CLOCK_THEMES,
  COATS,
  GLASSES,
  HATS,
  KEYBOARD_THEMES,
  MOUSE_THEMES,
  NECKS,
} from '../data/catalog';
import type {
  AccessoryCategory,
  CatStyle,
  ClockThemeId,
  CoatId,
  GlassesId,
  HatId,
  KeyboardThemeId,
  MouseThemeId,
  NeckId,
  TodoTask,
} from '../types/mokataps';
import { AccessoryMiniIcon } from './AccessorySvg';
import { CatStage } from './CatStage';

interface DressUpViewProps {
  style: CatStyle;
  onChangeStyle: (patch: Partial<CatStyle>) => void;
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
  activeTask: TodoTask | null;
  pendingTasks: TodoTask[];
  onSelectTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onAddTask: (title: string) => void;
  showDesktopPet: boolean;
  hideOnFullscreen: boolean;
  clickThroughPet: boolean;
  launchOnStartup: boolean;
  onToggleDesktopPet: (next: boolean) => void;
  onToggleHideOnFullscreen: (next: boolean) => void;
  onToggleClickThroughPet: (next: boolean) => void;
  onToggleLaunchOnStartup: (next: boolean) => void;
}

function CoatAvatar({ coatId }: { coatId: CoatId }) {
  const coat = COATS.find((c) => c.id === coatId) ?? COATS[0];
  return (
    <svg viewBox="0 0 80 80" className="w-12 h-12" aria-hidden="true">
      <path d="M18 38 L16 14 L34 26 Z" fill={coat.patchA ?? coat.points ?? coat.body} stroke={coat.outline} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M62 38 L64 14 L46 26 Z" fill={coat.patchB ?? coat.points ?? coat.body} stroke={coat.outline} strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="40" cy="46" rx="25" ry="20" fill={coat.body} stroke={coat.outline} strokeWidth="2.4" />
      {coat.patchA && <ellipse cx="27" cy="39" rx="10" ry="8" fill={coat.patchA} />}
      {coat.patchB && <ellipse cx="53" cy="39" rx="10" ry="9" fill={coat.patchB} />}
      {coat.points && <ellipse cx="40" cy="51" rx="14" ry="11" fill={coat.points} opacity="0.88" />}
      {coat.stripes && (
        <g stroke={coat.stripes} strokeWidth="2.4" strokeLinecap="round" opacity="0.78">
          <line x1="34" y1="30" x2="32" y2="36" />
          <line x1="40" y1="29" x2="40" y2="36" />
          <line x1="46" y1="30" x2="48" y2="36" />
        </g>
      )}
      <circle cx="30" cy="46" r="6.5" fill={coat.eyeIris} />
      <circle cx="50" cy="46" r="6.5" fill={coat.eyeIris} />
      <circle cx="30" cy="46" r="3" fill="#181513" />
      <circle cx="50" cy="46" r="3" fill="#181513" />
      <circle cx="28" cy="44" r="1.4" fill="#FFFFFF" />
      <circle cx="48" cy="44" r="1.4" fill="#FFFFFF" />
      <polygon points="37,54 43,54 40,58" fill={coat.nose} />
    </svg>
  );
}

export function DressUpView({
  style,
  onChangeStyle,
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
  activeTask,
  pendingTasks,
  onSelectTask,
  onCompleteTask,
  onAddTask,
  showDesktopPet,
  hideOnFullscreen,
  clickThroughPet,
  launchOnStartup,
  onToggleDesktopPet,
  onToggleHideOnFullscreen,
  onToggleClickThroughPet,
  onToggleLaunchOnStartup,
}: DressUpViewProps) {
  const [category, setCategory] = useState<AccessoryCategory>('hats');
  const currentCoat = COATS.find((c) => c.id === style.coat) ?? COATS[0];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
          Ten coats.{' '}
          <span className="text-accent">One very good cat.</span>
        </h1>
        <p className="text-sm sm:text-base text-ink-soft mt-2">
          Pick a coat, then dress your cat up with hats, glasses, collars, and matching desk gear. Everything updates live and saves offline.
        </p>
      </div>

      <div className="bg-soft rounded-3xl border border-warm p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left live preview stage */}
        <div className="lg:col-span-6 bg-surface rounded-2xl border border-warm min-h-[340px] flex items-end justify-center pt-10 pb-6 px-4">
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
            eyeTracking={eyeTracking}
            typingAnimation={typingAnimation}
            isSwatting={false}
            swatDomain={null}
            isNapping={false}
            showStickyNote={false}
            activeTask={activeTask}
            pendingTasks={pendingTasks}
            promptingTask={false}
            onDismissPrompt={() => {}}
            onSelectTask={onSelectTask}
            onCompleteTask={onCompleteTask}
            onAddTask={onAddTask}
          />
        </div>

        {/* Right selector controls */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {currentCoat.name}
            </h2>
            <p className="text-sm text-ink-soft mt-0.5">{currentCoat.description}</p>
          </div>

          {/* 10 Coat circles */}
          <div className="grid grid-cols-5 gap-3">
            {COATS.map((coat) => {
              const selected = style.coat === coat.id;
              return (
                <button
                  key={coat.id}
                  type="button"
                  onClick={() => onChangeStyle({ coat: coat.id })}
                  aria-label={coat.name}
                  aria-pressed={selected}
                  title={coat.name}
                  className={`aspect-square rounded-full bg-surface flex items-center justify-center border-2 transition-transform duration-150 hover:scale-105 cursor-pointer ${
                    selected
                      ? 'border-accent shadow-sm'
                      : 'border-warm hover:border-accent-border'
                  }`}
                >
                  <CoatAvatar coatId={coat.id} />
                </button>
              );
            })}
          </div>

          {/* Accessory Category Tabs */}
          <div className="space-y-3">
            <div
              role="tablist"
              aria-label="Accessories"
              className="flex flex-wrap gap-1 p-1 rounded-2xl bg-surface border border-warm"
            >
              {ACCESSORY_CATEGORIES.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    className={`flex-1 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-ink text-canvas'
                        : 'text-ink-soft hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Accessory Grids */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {category === 'hats' &&
                HATS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ hat: item.id as HatId })}
                    aria-label={item.name}
                    aria-pressed={style.hat === item.id}
                    className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.hat === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <AccessoryMiniIcon category="hats" id={item.id} />
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}

              {category === 'glasses' &&
                GLASSES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ glasses: item.id as GlassesId })}
                    aria-label={item.name}
                    aria-pressed={style.glasses === item.id}
                    className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.glasses === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <AccessoryMiniIcon category="glasses" id={item.id} />
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}

              {category === 'neck' &&
                NECKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ neck: item.id as NeckId })}
                    aria-label={item.name}
                    aria-pressed={style.neck === item.id}
                    className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.neck === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <AccessoryMiniIcon category="neck" id={item.id} />
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}

              {category === 'keyboard' &&
                KEYBOARD_THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ keyboard: item.id as KeyboardThemeId })}
                    aria-label={item.name}
                    aria-pressed={style.keyboard === item.id}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.keyboard === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <div
                      className="w-full h-7 rounded-md flex items-center justify-center gap-1 px-1.5 border"
                      style={{ backgroundColor: item.frame, borderColor: item.border }}
                    >
                      <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: item.keycap }} />
                      <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: item.modifier }} />
                      <span className="w-3.5 h-2.5 rounded-[2px]" style={{ backgroundColor: item.accent }} />
                    </div>
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}

              {category === 'mouse' &&
                MOUSE_THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ mouse: item.id as MouseThemeId })}
                    aria-label={item.name}
                    aria-pressed={style.mouse === item.id}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.mouse === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <span
                      className="w-9 h-7 rounded-full flex items-center justify-center border-2"
                      style={{ backgroundColor: item.pad, borderColor: item.accent }}
                    >
                      <span
                        className="w-4 h-5 rounded-full border"
                        style={{ backgroundColor: item.body, borderColor: item.accent }}
                      />
                    </span>
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}

              {category === 'clock' &&
                CLOCK_THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ clock: item.id as ClockThemeId })}
                    aria-label={item.name}
                    aria-pressed={style.clock === item.id}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl bg-surface border-2 transition-colors cursor-pointer ${
                      style.clock === item.id
                        ? 'border-accent bg-accent-soft'
                        : 'border-warm hover:border-accent-border'
                    }`}
                  >
                    <div
                      className="px-2 py-1 rounded border font-mono-tabular text-[11px] font-semibold"
                      style={{
                        backgroundColor: item.body,
                        borderColor: item.border,
                        color: item.digit,
                      }}
                    >
                      <span className="px-1 rounded" style={{ backgroundColor: item.screen }}>
                        25:00
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-ink-soft truncate max-w-full">
                      {item.name}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          {/* DESKTOP quick controls matching MokaTaps Dress Up */}
          <div className="bg-surface rounded-2xl border border-warm p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">Desktop</p>
            <label className="flex items-center justify-between text-xs font-semibold text-ink cursor-pointer">
              <span>Show the cat on your desktop</span>
              <input
                type="checkbox"
                checked={showDesktopPet}
                onChange={(e) => onToggleDesktopPet(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-semibold text-ink cursor-pointer">
              <span>Hide during full-screen apps</span>
              <input
                type="checkbox"
                checked={hideOnFullscreen}
                onChange={(e) => onToggleHideOnFullscreen(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-semibold text-ink cursor-pointer">
              <span>Click-through floating cat (ghost mode)</span>
              <input
                type="checkbox"
                checked={clickThroughPet}
                onChange={(e) => onToggleClickThroughPet(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-semibold text-ink cursor-pointer">
              <span>Start PurrDesk when Windows turns on</span>
              <input
                type="checkbox"
                checked={launchOnStartup}
                onChange={(e) => onToggleLaunchOnStartup(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
