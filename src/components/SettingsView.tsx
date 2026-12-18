import { useState } from 'react';
import { ExternalLink, Plus, RotateCcw, X } from 'lucide-react';
import { THEMES, WALLPAPERS } from '../data/catalog';
import type { AppSettings, BreakDisplayMode, KeySoundProfile, ThemeId, WallpaperId } from '../types/mokataps';
import { clampMinutes, normalizeDomain } from '../utils/logic';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onPreviewKeySound: (profile: KeySoundProfile) => void;
}

const KEY_PROFILES: { id: KeySoundProfile; label: string }[] = [
  { id: 'creamy', label: 'Creamy' },
  { id: 'thocky', label: 'Thocky' },
  { id: 'clicky', label: 'Clicky' },
  { id: 'soft', label: 'Soft' },
  { id: 'off', label: 'Off' },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetAll,
  onPreviewKeySound,
}: SettingsViewProps) {
  const [siteDraft, setSiteDraft] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);

  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeDomain(siteDraft);
    if (!cleaned) return;
    if (!settings.blockedSites.includes(cleaned)) {
      onUpdateSettings({ blockedSites: [...settings.blockedSites, cleaned] });
    }
    setSiteDraft('');
  };

  const handleRemoveSite = (site: string) => {
    onUpdateSettings({ blockedSites: settings.blockedSites.filter((s) => s !== site) });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
          Settings &amp;{' '}
          <span className="text-accent">offline install.</span>
        </h1>
        <p className="text-sm sm:text-base text-ink-soft mt-1.5">
          Everything saves locally on your device—no account, no cloud, no ads.
        </p>
      </div>

      {/* Offline Install Card */}
      <section className="bg-soft rounded-2xl border border-warm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            Install PurrDesk offline
          </h2>
          <p className="text-sm text-ink-soft mt-0.5 max-w-xl">
            Works completely without internet once cached. Install directly as a standalone desktop or mobile app, or push to GitHub to auto-build Windows <code>.exe</code> and Android <code>.apk</code> installers.
          </p>
        </div>
        <PWAInstallButton />
      </section>

      {/* Full App Theme Picker */}
      <section className="bg-surface rounded-2xl border border-warm p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">App theme</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Switch the entire workspace color palette anytime — including dark mode.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {THEMES.map((t) => {
            const selected = (settings.theme ?? 'warm-cream') === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: t.id as ThemeId })}
                aria-pressed={selected}
                className={`text-left rounded-xl border-2 p-3 transition-all cursor-pointer ${
                  selected ? 'border-accent shadow-xs' : 'border-warm hover:border-accent-border'
                }`}
                style={{ backgroundColor: t.surface }}
              >
                <div className="flex items-center gap-1.5 mb-2.5">
                  <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: t.canvas }} />
                  <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: t.accent }} />
                  <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: t.ink }} />
                </div>
                <span className="block text-xs font-bold leading-tight" style={{ color: t.ink }}>
                  {t.name}
                </span>
                <span className="block text-[11px] leading-tight mt-0.5 opacity-75" style={{ color: t.ink }}>
                  {t.isDark ? 'Dark mode' : 'Light mode'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Timer Settings */}
        <section className="bg-surface rounded-2xl border border-warm p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Timer &amp; breaks</h2>
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-semibold text-ink-soft">
              Focus (min)
              <input
                type="number"
                min={1}
                max={90}
                value={settings.focusMinutes}
                onChange={(e) =>
                  onUpdateSettings({ focusMinutes: clampMinutes(Number(e.target.value)) })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas font-mono-tabular text-sm text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-soft">
              Short (min)
              <input
                type="number"
                min={1}
                max={45}
                value={settings.shortBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({ shortBreakMinutes: clampMinutes(Number(e.target.value)) })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas font-mono-tabular text-sm text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-soft">
              Long (min)
              <input
                type="number"
                min={1}
                max={60}
                value={settings.longBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({ longBreakMinutes: clampMinutes(Number(e.target.value)) })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas font-mono-tabular text-sm text-ink"
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-soft">Nap break style</p>
            <div className="flex gap-2">
              {([
                { id: 'basket-overlay', label: 'Basket overlay' },
                { id: 'corner', label: 'Stay in corner' },
              ] as { id: BreakDisplayMode; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ breakDisplay: opt.id })}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    settings.breakDisplay === opt.id
                      ? 'bg-accent-soft border-accent text-ink'
                      : 'bg-canvas border-warm text-ink-soft'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer">
            <span>Auto-start breaks when focus finishes</span>
            <input
              type="checkbox"
              checked={settings.autoStartBreaks}
              onChange={(e) => onUpdateSettings({ autoStartBreaks: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
        </section>

        {/* Keyboard & Cat Behaviors */}
        <section className="bg-surface rounded-2xl border border-warm p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Keyboard &amp; cat</h2>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-soft">Key switch sound</p>
            <div className="flex flex-wrap gap-1.5">
              {KEY_PROFILES.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ keySound: profile.id });
                    onPreviewKeySound(profile.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    settings.keySound === profile.id
                      ? 'bg-ink border-ink text-canvas'
                      : 'bg-canvas border-warm text-ink-soft'
                  }`}
                >
                  {profile.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {([
              { key: 'typingAnimation', label: 'Typing paw animations' },
              { key: 'eyeTracking', label: 'Cat eyes follow cursor' },
              { key: 'purrOnPat', label: 'Purr sound when patting' },
              { key: 'showStickyNote', label: 'Show sticky note next to cat' },
            ] as const).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Wallpaper Picker */}
        <section className="bg-surface rounded-2xl border border-warm p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Desk wallpaper</h2>
          <div className="grid grid-cols-2 gap-3">
            {WALLPAPERS.map((wp) => {
              const selected = settings.wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onUpdateSettings({ wallpaper: wp.id as WallpaperId })}
                  className={`text-left rounded-xl border-2 overflow-hidden transition-colors cursor-pointer ${
                    selected ? 'border-accent' : 'border-warm hover:border-accent-border'
                  }`}
                >
                  <div
                    className="h-14 w-full bg-cover bg-center"
                    style={{ backgroundImage: wp.preview }}
                  />
                  <div className="p-2 bg-surface">
                    <span className="block text-xs font-bold text-ink">{wp.name}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Focus Guard Blocklist */}
        <section className="bg-surface rounded-2xl border border-warm p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-ink">Focus Guard</h2>
            <label className="flex items-center gap-2 text-xs font-semibold text-ink-soft cursor-pointer">
              <input
                type="checkbox"
                checked={settings.focusGuardEnabled}
                onChange={(e) => onUpdateSettings({ focusGuardEnabled: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              Enabled
            </label>
          </div>

          <form onSubmit={handleAddSite} className="flex gap-2">
            <input
              type="text"
              value={siteDraft}
              onChange={(e) => setSiteDraft(e.target.value)}
              placeholder="e.g. twitch.tv"
              aria-label="Add site to blocklist"
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl border border-warm bg-canvas text-ink"
            />
            <button
              type="submit"
              aria-label="Add blocked site"
              className="px-3.5 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {settings.blockedSites.map((site) => (
              <span
                key={site}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-soft text-xs font-semibold text-ink"
              >
                {site}
                <button
                  type="button"
                  onClick={() => handleRemoveSite(site)}
                  aria-label={`Remove ${site} from blocklist`}
                  className="text-ink-muted hover:text-accent cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Developer / About */}
      <section className="bg-surface rounded-2xl border border-warm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">About PurrDesk</h2>
          <p className="text-sm text-ink-soft mt-0.5">
            Developed by <span className="font-bold text-ink">Eliyas Hossain Anik</span>
          </p>
        </div>
        <a
          href="https://eliyasha.netlify.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-soft border border-warm text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0"
        >
          <span>eliyasha.netlify.app</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>

      {/* Reset local data */}
      <div className="flex items-center justify-between pt-2 border-t border-warm">
        <p className="text-xs text-ink-muted">
          All data stays in your browser&apos;s local storage. Reset restores the sample starter desk.
        </p>
        {!resetConfirm ? (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-warm text-xs font-semibold text-ink-soft hover:text-accent transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset local data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setResetConfirm(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setResetConfirm(false)}
              className="px-3 py-2 rounded-xl bg-surface border border-warm text-xs font-semibold text-ink-soft cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
