import {
  CloudLightning,
  CloudRain,
  Feather,
  Flame,
  Keyboard,
  Sprout,
  Volume2,
  VolumeX,
  Waves,
  Wheat,
  Wind,
} from 'lucide-react';
import { SOUND_MIXES, SOUNDS } from '../data/catalog';
import type { CatStyle, KeySoundProfile, SoundId } from '../types/mokataps';
import { CatStage } from './CatStage';

interface SoundsViewProps {
  style: CatStyle;
  activeSounds: SoundId[];
  soundLevels: Record<SoundId, number>;
  masterVolume: number;
  activeMixId: string | null;
  keySound: KeySoundProfile;
  onlyDuringFocus: boolean;
  onSelectKeySound: (profile: KeySoundProfile) => void;
  onToggleOnlyDuringFocus: (next: boolean) => void;
  onToggleSound: (id: SoundId) => void;
  onSetSoundLevel: (id: SoundId, level: number) => void;
  onApplyMix: (mixId: string) => void;
  onSetMasterVolume: (vol: number) => void;
  onStopAll: () => void;
  timerSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
}

const KEYBOARD_PROFILES: { id: KeySoundProfile; label: string; desc: string }[] = [
  { id: 'off', label: 'Off', desc: 'Silent desk' },
  { id: 'creamy', label: 'Creamy', desc: 'Warm, velvety, rounded' },
  { id: 'thocky', label: 'Thocky', desc: 'Deep, damped bottom-out' },
  { id: 'clicky', label: 'Clicky', desc: 'Crisp mechanical snap' },
  { id: 'soft', label: 'Soft', desc: 'Quiet late-night tap' },
];

function SoundIcon({ id, className }: { id: SoundId; className?: string }) {
  switch (id) {
    case 'rain':
      return <CloudRain className={className} />;
    case 'thunder':
      return <CloudLightning className={className} />;
    case 'ocean':
      return <Waves className={className} />;
    case 'birdsong':
      return <Feather className={className} />;
    case 'grassland':
      return <Sprout className={className} />;
    case 'paddy':
      return <Wheat className={className} />;
    case 'stream':
      return <Waves className={className} />;
    case 'fireplace':
      return <Flame className={className} />;
    case 'white-noise':
    case 'brown-noise':
      return <Wind className={className} />;
  }
}

export function SoundsView({
  style,
  activeSounds,
  soundLevels,
  masterVolume,
  activeMixId,
  keySound,
  onlyDuringFocus,
  onSelectKeySound,
  onToggleOnlyDuringFocus,
  onToggleSound,
  onSetSoundLevel,
  onApplyMix,
  onSetMasterVolume,
  onStopAll,
  timerSeconds,
  timerRunning,
  onToggleTimer,
}: SoundsViewProps) {
  const activeMix = SOUND_MIXES.find((m) => m.id === activeMixId);
  const nowPlayingLabel =
    activeSounds.length === 0
      ? 'Tap a sound to listen'
      : activeMix
        ? activeMix.name
        : activeSounds
            .map((id) => SOUNDS.find((s) => s.id === id)?.name)
            .filter(Boolean)
            .join(', ');

  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-ink">
          Rain on the window.{' '}
          <span className="text-accent">Cat on the desk.</span>
        </h1>
        <p className="text-xs sm:text-base text-ink-soft mt-2">
          Synthesized offline with zero internet needed. Choose your keyboard switch sound, pick a mix, or blend your own soundscape.
        </p>
      </div>

      <div className="bg-soft rounded-3xl border border-warm p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* KEYBOARD SOUNDS section */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted">
              <Keyboard className="w-3.5 h-3.5 text-accent" />
              <span>Keyboard sounds</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {KEYBOARD_PROFILES.map((p) => {
                const active = keySound === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectKeySound(p.id)}
                    aria-pressed={active}
                    className={`text-left px-3 py-2.5 rounded-xl border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent-soft border-accent text-ink'
                        : 'bg-surface border-transparent hover:border-warm text-ink'
                    }`}
                  >
                    <span className="block text-xs font-bold">{p.label}</span>
                    <span className="block text-[10px] text-ink-muted leading-tight mt-0.5">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Now Playing header + Only during focus toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-warm">
            <div>
              <p className="text-xs font-semibold text-ink-muted">Now playing</p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
                {nowPlayingLabel}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-ink-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyDuringFocus}
                  onChange={(e) => onToggleOnlyDuringFocus(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>Only during focus</span>
              </label>
              {activeSounds.length > 0 && (
                <button
                  type="button"
                  onClick={onStopAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-warm text-xs font-semibold text-ink-soft hover:text-accent transition-colors cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  Mute all
                </button>
              )}
            </div>
          </div>

          {/* Active Sound Sliders (mirrors MokaTaps top mixer) */}
          {activeSounds.length > 0 && (
            <div className="bg-surface rounded-2xl border border-warm p-3.5 space-y-2.5">
              {activeSounds.map((id) => {
                const spec = SOUNDS.find((s) => s.id === id);
                if (!spec) return null;
                return (
                  <div key={id} className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                      <SoundIcon id={id} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-ink w-24 truncate shrink-0">
                      {spec.name}
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={soundLevels[id] ?? 60}
                      onChange={(e) => onSetSoundLevel(id, Number(e.target.value))}
                      aria-label={`${spec.name} mix level`}
                      className="flex-1 moka-slider"
                    />
                    <span className="font-mono-tabular text-[11px] font-semibold text-ink-soft w-8 text-right shrink-0">
                      {soundLevels[id] ?? 60}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSound(id)}
                      aria-label={`Remove ${spec.name}`}
                      className="text-ink-muted hover:text-accent text-xs font-bold px-1 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 6 One-Tap Mixes */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Mixes</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SOUND_MIXES.map((mix) => {
                const selected = activeMixId === mix.id && activeSounds.length > 0;
                const keys = Object.keys(mix.sounds) as SoundId[];
                return (
                  <button
                    key={mix.id}
                    type="button"
                    onClick={() => onApplyMix(mix.id)}
                    aria-pressed={selected}
                    className={`text-left px-4 py-3 rounded-2xl border-2 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-accent-soft border-accent text-ink'
                        : 'bg-surface border-transparent hover:border-warm text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-accent mb-1.5">
                      {keys.map((k) => (
                        <SoundIcon key={k} id={k} className="w-3.5 h-3.5" />
                      ))}
                    </div>
                    <span className="block text-sm font-bold">{mix.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Individual Sound Channels */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">All sounds</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {SOUNDS.map((sound) => {
                const active = activeSounds.includes(sound.id);
                return (
                  <div
                    key={sound.id}
                    className={`rounded-2xl border-2 transition-colors p-2.5 flex flex-col items-center gap-2 ${
                      active
                        ? 'bg-surface border-accent shadow-xs'
                        : 'bg-surface border-transparent hover:border-warm'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSound(sound.id)}
                      aria-pressed={active}
                      className="w-full flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                          active ? 'bg-accent text-white' : 'bg-accent-soft text-accent'
                        }`}
                      >
                        <SoundIcon id={sound.id} className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-ink text-center leading-tight">
                        {sound.name}
                      </span>
                    </button>
                    {active && (
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={soundLevels[sound.id] ?? 60}
                        onChange={(e) => onSetSoundLevel(sound.id, Number(e.target.value))}
                        aria-label={`${sound.name} volume`}
                        className="w-full moka-slider"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Master Volume */}
          <div className="bg-surface rounded-2xl border border-warm px-4 py-3.5 flex items-center gap-4">
            <Volume2 className="w-4 h-4 text-accent shrink-0" />
            <label htmlFor="master-volume" className="text-xs font-bold text-ink whitespace-nowrap">
              Volume
            </label>
            <input
              id="master-volume"
              type="range"
              min={0}
              max={100}
              value={masterVolume}
              onChange={(e) => onSetMasterVolume(Number(e.target.value))}
              aria-label="Volume"
              className="flex-1 moka-slider"
            />
            <span className="font-mono-tabular text-xs font-semibold text-ink-soft w-9 text-right">
              {masterVolume}%
            </span>
          </div>
        </div>

        {/* Right cozy cat companion */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center bg-surface rounded-2xl border border-warm p-6 min-h-[290px]">
          <CatStage
            style={style}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            onToggleTimer={onToggleTimer}
            onAdjustMinutes={() => {}}
            lastKey={null}
            lastKeySide={null}
            keyTick={0}
            isPatting={activeSounds.length > 0}
            onPatStart={() => {}}
            onPatEnd={() => {}}
            eyeTracking={false}
            typingAnimation={false}
            isSwatting={false}
            swatDomain={null}
            isNapping={false}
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
          <p className="text-xs text-ink-muted text-center mt-2">
            {onlyDuringFocus && !timerRunning && activeSounds.length > 0
              ? 'Waiting for Focus timer to start playing.'
              : activeSounds.length > 0
                ? 'PurrDesk is happily listening along.'
                : 'Tap any sound or mix to start listening.'}
          </p>
        </div>
      </div>
    </div>
  );
}
