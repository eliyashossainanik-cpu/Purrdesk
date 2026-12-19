import { useEffect, useState, type FormEvent } from 'react';
import {
  AppWindow,
  Download,
  ExternalLink,
  Globe,
  Lock,
  MonitorUp,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { APP_PRESETS, SITE_PRESETS, THEMES, WALLPAPERS } from '../data/catalog';
import type {
  AppSettings,
  BreakDisplayMode,
  KeySoundProfile,
  SwatLogEntry,
  ThemeId,
  WallpaperId,
} from '../types/mokataps';
import type { UpdateStatusPayload } from '../types/electron';
import { downloadBrowserExtensionZip } from '../utils/extensionBundle';
import { getAndroidFocusShield } from '../utils/androidBridge';
import { clampMinutes, normalizeDomain } from '../utils/logic';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  swatLog: SwatLogEntry[];
  timerRunning: boolean;
  isDesktopApp: boolean;
  updateStatus: UpdateStatusPayload;
  onCheckUpdates: () => void;
  onDownloadUpdate: () => void;
  onInstallUpdate: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearSwatLog: () => void;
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
  swatLog,
  timerRunning,
  isDesktopApp,
  updateStatus,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onUpdateSettings,
  onClearSwatLog,
  onResetAll,
  onPreviewKeySound,
}: SettingsViewProps) {
  const [shieldTab, setShieldTab] = useState<'sites' | 'apps'>('sites');
  const [siteDraft, setSiteDraft] = useState('');
  const [appDraft, setAppDraft] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);
  const [zipFeedback, setZipFeedback] = useState<string | null>(null);
  const [petNote, setPetNote] = useState<string | null>(null);
  const [androidEnabled, setAndroidEnabled] = useState<boolean | null>(null);
  const androidShield = getAndroidFocusShield();

  const refreshAndroidShieldStatus = () => {
    if (!androidShield) return;
    void androidShield.getStatus().then((res) => setAndroidEnabled(res.accessibilityEnabled));
  };

  useEffect(() => {
    if (!androidShield) return;
    refreshAndroidShieldStatus();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshAndroidShieldStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(androidShield)]);

  const isLocked = settings.strictFocusGuard && timerRunning;

  const handleAddSite = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeDomain(siteDraft);
    if (!cleaned || settings.blockedSites.includes(cleaned)) return;
    onUpdateSettings({ blockedSites: [...settings.blockedSites, cleaned] });
    setSiteDraft('');
  };

  const handleToggleSitePreset = (domain: string) => {
    const exists = settings.blockedSites.includes(domain);
    if (exists && isLocked) return;
    onUpdateSettings({
      blockedSites: exists
        ? settings.blockedSites.filter((s) => s !== domain)
        : [...settings.blockedSites, domain],
    });
  };

  const handleRemoveSite = (site: string) => {
    if (isLocked) return;
    onUpdateSettings({ blockedSites: settings.blockedSites.filter((s) => s !== site) });
  };

  const handleAddApp = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = appDraft.trim().toLowerCase().replace(/\.exe$/i, '').replace(/[^a-z0-9._-]/g, '');
    if (cleaned.length < 3 || settings.blockedApps.includes(cleaned)) return;
    onUpdateSettings({ blockedApps: [...settings.blockedApps, cleaned] });
    setAppDraft('');
  };

  const handleToggleAppPreset = (appId: string) => {
    const exists = settings.blockedApps.includes(appId);
    if (exists && isLocked) return;
    onUpdateSettings({
      blockedApps: exists
        ? settings.blockedApps.filter((a) => a !== appId)
        : [...settings.blockedApps, appId],
    });
  };

  const handleRemoveApp = (appId: string) => {
    if (isLocked) return;
    onUpdateSettings({ blockedApps: settings.blockedApps.filter((a) => a !== appId) });
  };

  const handleDownloadExtension = async () => {
    await downloadBrowserExtensionZip(settings.blockedSites);
    setZipFeedback(
      'Downloaded PurrDesk-Browser-Blocker-v2.2.zip! Remove the old extension first, then load this unpacked folder in chrome://extensions.',
    );
    window.setTimeout(() => setZipFeedback(null), 6500);
  };

  const handleShowPetNow = () => {
    onUpdateSettings({ showDesktopPet: true });
    if (isDesktopApp) {
      void window.purrdeskDesktop?.setPetVisible(true);
      setPetNote('Floating cat is now visible above your Windows desktop.');
    } else {
      setPetNote('Available inside the Windows PurrDesk.exe installer.');
    }
    window.setTimeout(() => setPetNote(null), 4000);
  };

  const handleTestSwat = () => {
    if (isDesktopApp) {
      void window.purrdeskDesktop?.triggerTestSwat('youtube.com');
      setPetNote('Triggered a live paw-swat on your floating desktop cat!');
    } else {
      setPetNote('Live desktop paw-swat runs inside PurrDesk.exe on Windows.');
    }
    window.setTimeout(() => setPetNote(null), 4000);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
          Settings &amp; <span className="text-accent">Focus Shield.</span>
        </h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">
          Everything saves locally on your device—no account, no cloud, no ads.
        </p>
      </div>

      {/* Offline Install Card */}
      <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <img
            src="./icon.png"
            alt="PurrDesk logo"
            className="w-11 h-11 rounded-xl border border-warm shrink-0 object-cover"
          />
          <div className="max-w-xl">
            <h2 className="font-display text-base sm:text-lg font-semibold text-ink">
              Install PurrDesk offline
            </h2>
            <p className="text-xs sm:text-sm text-ink-soft mt-0.5 leading-relaxed">
              Runs completely without internet once installed. Includes custom logo icons for Web/PWA, Windows <span className="font-mono-tabular font-semibold text-ink">.exe</span>, and Android <span className="font-mono-tabular font-semibold text-ink">.apk</span>.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <PWAInstallButton />
        </div>
      </section>

      {/* Auto-Update & Floating Desktop Cat Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Floating Desktop Cat Overlay */}
        <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MonitorUp className="w-5 h-5 text-accent mt-0.5 shrink-0" />
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-ink">
                  Floating Desktop Cat
                </h2>
                <p className="text-xs text-ink-soft mt-0.5 leading-snug">
                  When you minimize or close <span className="font-mono-tabular">PurrDesk.exe</span>, your cat floats transparently on top of your Windows screen and swats blocked tabs live.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.showDesktopPet}
                onChange={(e) => {
                  const next = e.target.checked;
                  onUpdateSettings({ showDesktopPet: next });
                  if (isDesktopApp) void window.purrdeskDesktop?.setPetVisible(next);
                }}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              On
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleShowPetNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors cursor-pointer"
            >
              <MonitorUp className="w-3.5 h-3.5" />
              Show cat on screen now
            </button>
            <button
              type="button"
              onClick={handleTestSwat}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-soft border border-warm text-xs font-semibold text-ink hover:border-accent transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              Test paw swat
            </button>
          </div>
          <label className="flex items-center justify-between text-xs font-semibold text-ink-soft cursor-pointer pt-1 border-t border-warm/70">
            <span>Hide floating cat during full-screen apps &amp; videos</span>
            <input
              type="checkbox"
              checked={settings.hideOnFullscreen}
              onChange={(e) => onUpdateSettings({ hideOnFullscreen: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-semibold text-ink-soft cursor-pointer">
            <span>Click-through floating cat (clicks pass behind it)</span>
            <input
              type="checkbox"
              checked={settings.clickThroughPet}
              onChange={(e) => onUpdateSettings({ clickThroughPet: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-semibold text-ink-soft cursor-pointer">
            <span>Start PurrDesk automatically when Windows turns on</span>
            <input
              type="checkbox"
              checked={settings.launchOnStartup}
              onChange={(e) => onUpdateSettings({ launchOnStartup: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
          {petNote && (
            <p className="text-xs font-semibold text-accent" role="status">
              {petNote}
            </p>
          )}
        </section>

        {/* Automatic App Updates */}
        <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <RefreshCw
                className={`w-5 h-5 text-accent mt-0.5 shrink-0 ${
                  updateStatus.phase === 'checking' || updateStatus.phase === 'downloading'
                    ? 'animate-spin'
                    : ''
                }`}
              />
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-ink">
                  Auto Updates{' '}
                  <span className="font-mono-tabular text-xs font-semibold text-ink-muted ml-1">
                    v{updateStatus.currentVersion}
                  </span>
                </h2>
                <p className="text-xs text-ink-soft mt-0.5 leading-snug">
                  {isDesktopApp
                    ? 'Checks GitHub Releases automatically, downloads new Windows updates in the background, and installs in one click.'
                    : 'Auto-downloading in-app updates work automatically inside the Windows PurrDesk.exe installer (Web updates itself automatically).'}
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.autoCheckUpdates}
                onChange={(e) => onUpdateSettings({ autoCheckUpdates: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              Auto
            </label>
          </div>

          {updateStatus.phase === 'downloading' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-semibold text-ink-soft">
                <span>Downloading PurrDesk v{updateStatus.latestVersion}…</span>
                <span className="font-mono-tabular">{updateStatus.progress ?? 0}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-soft overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(2, updateStatus.progress ?? 0))}%` }}
                />
              </div>
            </div>
          )}

          {updateStatus.message && (
            <p
              className={`text-xs font-semibold ${
                updateStatus.phase === 'error'
                  ? 'text-accent'
                  : updateStatus.phase === 'downloaded' || updateStatus.phase === 'up-to-date'
                    ? 'text-ink'
                    : 'text-ink-soft'
              }`}
              role="status"
            >
              {updateStatus.message}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {updateStatus.phase === 'downloaded' ? (
              <button
                type="button"
                onClick={onInstallUpdate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Restart &amp; Install v{updateStatus.latestVersion}
              </button>
            ) : updateStatus.phase === 'available' ? (
              <button
                type="button"
                onClick={onDownloadUpdate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download v{updateStatus.latestVersion}
              </button>
            ) : (
              <button
                type="button"
                disabled={!isDesktopApp || updateStatus.phase === 'checking' || updateStatus.phase === 'downloading'}
                onClick={onCheckUpdates}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {updateStatus.phase === 'checking' ? 'Checking…' : 'Check for updates'}
              </button>
            )}
            <a
              href={updateStatus.releaseUrl || 'https://github.com/eliyashossainanik-cpu/purrdesk-releases/releases'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-soft border border-warm text-xs font-semibold text-ink hover:border-accent transition-colors"
            >
              <span>Releases</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </section>
      </div>

      {/* Theme Picker Card */}
      <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">App theme</h2>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Switch the entire workspace color palette anytime — including dark mode.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {THEMES.map((t) => {
            const active = (settings.theme ?? 'warm-cream') === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: t.id as ThemeId })}
                aria-pressed={active}
                className={`text-left rounded-xl border-2 p-3 transition-all cursor-pointer ${
                  active
                    ? 'border-accent ring-1 ring-accent/30 shadow-xs'
                    : 'border-warm hover:border-accent-border'
                }`}
                style={{ backgroundColor: t.surface, color: t.ink }}
              >
                <div className="flex items-center gap-1.5 mb-2.5">
                  <span
                    className="w-5 h-5 rounded-full border border-black/15"
                    style={{ backgroundColor: t.canvas }}
                  />
                  <span
                    className="w-5 h-5 rounded-full border border-black/15"
                    style={{ backgroundColor: t.accent }}
                  />
                  <span
                    className="w-5 h-5 rounded-full border border-black/15"
                    style={{ backgroundColor: t.ink }}
                  />
                </div>
                <span className="block text-xs font-bold leading-snug">{t.name}</span>
                <span className="block text-[11px] opacity-75 leading-snug mt-0.5">
                  {t.isDark ? 'Dark mode' : 'Light mode'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upgraded Focus Shield: Real Browser + Windows App Blocker */}
      <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-accent mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Focus Shield (Browser &amp; App Blocker)
              </h2>
              <p className="text-xs text-ink-soft mt-0.5">
                Block distracting websites in Chrome/Edge/Brave and close distracting apps on the Windows desktop <span className="font-mono-tabular">.exe</span>.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={settings.focusGuardEnabled}
              disabled={isLocked}
              onChange={(e) => onUpdateSettings({ focusGuardEnabled: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
            Enabled
          </label>
        </div>

        {/* Strict Lock & Windows OS App Guard toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-start justify-between gap-3 rounded-xl border border-warm bg-canvas p-3 cursor-pointer">
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                <Lock className="w-3.5 h-3.5 text-accent" />
                Strict Lock Mode
              </span>
              <span className="block text-[11px] text-ink-soft leading-snug">
                Locks your blocklist during active Focus sprints so you can&apos;t remove sites or turn off Shield mid-session.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.strictFocusGuard}
              disabled={isLocked}
              onChange={(e) => onUpdateSettings({ strictFocusGuard: e.target.checked })}
              className="w-4 h-4 mt-0.5 accent-[var(--accent)] shrink-0"
            />
          </label>

          <label className="flex items-start justify-between gap-3 rounded-xl border border-warm bg-canvas p-3 cursor-pointer">
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                <AppWindow className="w-3.5 h-3.5 text-accent" />
                Windows Desktop App Guard
              </span>
              <span className="block text-[11px] text-ink-soft leading-snug">
                {isDesktopApp
                  ? 'Active on your Windows .exe — automatically closes listed apps while Focus runs.'
                  : 'Turns on automatically inside the Windows .exe installer (safe, no admin rights needed).'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.osAppGuardEnabled}
              disabled={isLocked}
              onChange={(e) => onUpdateSettings({ osAppGuardEnabled: e.target.checked })}
              className="w-4 h-4 mt-0.5 accent-[var(--accent)] shrink-0"
            />
          </label>
        </div>

        {isLocked && (
          <div className="flex items-center gap-2 rounded-xl bg-accent-soft border border-accent-border px-3 py-2 text-xs font-semibold text-ink">
            <Lock className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Strict Lock active — pause or finish your focus session to remove items.</span>
          </div>
        )}

        {/* Sites / Apps Tabs */}
        <div className="space-y-4">
          <div className="inline-flex p-1 rounded-xl bg-soft gap-1">
            <button
              type="button"
              onClick={() => setShieldTab('sites')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                shieldTab === 'sites' ? 'bg-surface text-ink shadow-xs' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Blocked Sites ({settings.blockedSites.length})
            </button>
            <button
              type="button"
              onClick={() => setShieldTab('apps')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                shieldTab === 'apps' ? 'bg-surface text-ink shadow-xs' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <AppWindow className="w-3.5 h-3.5" />
              Blocked Apps ({settings.blockedApps.length})
            </button>
          </div>

          {shieldTab === 'sites' ? (
            <div className="space-y-3">
              {/* Quick toggle presets */}
              <div className="flex flex-wrap gap-1.5">
                {SITE_PRESETS.map((domain) => {
                  const active = settings.blockedSites.includes(domain);
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => handleToggleSitePreset(domain)}
                      disabled={active && isLocked}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-canvas text-ink-soft border-warm hover:border-accent-border'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {domain}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddSite} className="flex gap-2">
                <input
                  type="text"
                  value={siteDraft}
                  onChange={(e) => setSiteDraft(e.target.value)}
                  placeholder="Add custom site (e.g. pinterest.com)"
                  aria-label="Add site to blocklist"
                  className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl border border-warm bg-canvas text-ink"
                />
                <button
                  type="submit"
                  aria-label="Add blocked site"
                  className="px-3.5 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {settings.blockedSites.map((site) => (
                  <span
                    key={site}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-soft text-xs font-semibold text-ink"
                  >
                    {site}
                    <button
                      type="button"
                      onClick={() => handleRemoveSite(site)}
                      disabled={isLocked}
                      aria-label={`Remove ${site} from blocklist`}
                      className="text-ink-muted hover:text-accent cursor-pointer disabled:opacity-40"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {APP_PRESETS.map((preset) => {
                  const active = settings.blockedApps.includes(preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleToggleAppPreset(preset.id)}
                      disabled={active && isLocked}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-canvas text-ink-soft border-warm hover:border-accent-border'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddApp} className="flex gap-2">
                <input
                  type="text"
                  value={appDraft}
                  onChange={(e) => setAppDraft(e.target.value)}
                  placeholder="Process name (e.g. vlc or slack)"
                  aria-label="Add app to blocklist"
                  className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl border border-warm bg-canvas text-ink"
                />
                <button
                  type="submit"
                  aria-label="Add blocked app"
                  className="px-3.5 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {settings.blockedApps.map((appId) => (
                  <span
                    key={appId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-soft text-xs font-semibold text-ink font-mono-tabular"
                  >
                    {appId}
                    <button
                      type="button"
                      onClick={() => handleRemoveApp(appId)}
                      disabled={isLocked}
                      aria-label={`Remove ${appId} from app blocklist`}
                      className="text-ink-muted hover:text-accent cursor-pointer disabled:opacity-40"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              {androidShield ? (
                <div className="rounded-xl border border-warm bg-canvas p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <span className="block text-xs font-bold text-ink">
                      Native Kotlin Android Focus Shield{' '}
                      <span className={androidEnabled ? 'text-[#4A8258]' : 'text-accent'}>
                        ({androidEnabled ? 'Active' : 'Permission needed'})
                      </span>
                    </span>
                    <span className="block text-[11px] text-ink-soft leading-snug">
                      Only closes listed apps while Focus or Stopwatch is running. Privacy-safe: never reads screen text or keystrokes.
                    </span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void androidShield.openAccessibilitySettings();
                        window.setTimeout(refreshAndroidShieldStatus, 1500);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
                    >
                      {androidEnabled ? 'Manage permission' : 'Enable Android Shield'}
                    </button>
                    <button
                      type="button"
                      onClick={refreshAndroidShieldStatus}
                      className="px-2.5 py-1.5 rounded-lg bg-soft border border-warm text-xs font-semibold text-ink cursor-pointer"
                    >
                      Check
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Android APK includes a native Kotlin <span className="font-mono-tabular">AccessibilityService</span> Focus Shield — install the APK and turn on <strong>PurrDesk Focus Shield</strong> in Android Accessibility settings (never reads screen text or keystrokes).
                </p>
              )}
            </div>
          )}
        </div>

        {/* One-Click Browser Blocker Extension Export */}
        <div className="rounded-xl bg-soft/70 border border-warm p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display text-sm font-semibold text-ink">
              Focus-Only Browser Blocker Extension v2.2 (Chrome / Edge / Brave)
            </h3>
            <p className="text-xs text-ink-soft leading-snug">
              Connects locally to <span className="font-mono-tabular">127.0.0.1:47321</span> (zero internet) and <strong>ONLY blocks your {settings.blockedSites.length} sites while the Focus timer is running</strong>. When paused, on break, or closed, all websites work normally. Opening a blocked site triggers the floating cat paw swat!
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDownloadExtension()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Extension v2.2 (.zip)
          </button>
        </div>

        {zipFeedback && (
          <p className="text-xs font-semibold text-accent" role="status">
            {zipFeedback}
          </p>
        )}

        {/* Recent Swat Log */}
        {swatLog.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-warm">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-ink">Recent swats ({swatLog.length})</h3>
              <button
                type="button"
                onClick={onClearSwatLog}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-accent cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {swatLog.slice(0, 10).map((entry) => (
                <span
                  key={entry.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-soft border border-accent-border text-[11px] font-semibold text-ink"
                >
                  <span className="uppercase text-[9px] text-accent">{entry.kind}</span>
                  <span>{entry.target}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Timer & Breaks */}
        <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Timer &amp; breaks</h2>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <label className="block text-xs font-semibold text-ink-soft">
              Focus (min)
              <input
                type="number"
                min={1}
                max={90}
                value={settings.focusMinutes}
                onChange={(e) => onUpdateSettings({ focusMinutes: clampMinutes(Number(e.target.value)) })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas text-ink font-mono-tabular text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-soft">
              Short (min)
              <input
                type="number"
                min={1}
                max={30}
                value={settings.shortBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({ shortBreakMinutes: Math.min(30, Math.max(1, Number(e.target.value) || 5)) })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas text-ink font-mono-tabular text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-soft">
              Long (min)
              <input
                type="number"
                min={5}
                max={60}
                value={settings.longBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({ longBreakMinutes: Math.min(60, Math.max(5, Number(e.target.value) || 15)) })
                }
                className="mt-1 w-full px-3 py-2 rounded-xl border border-warm bg-canvas text-ink font-mono-tabular text-sm"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink-soft">Nap break style</span>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'basket-overlay', label: 'Basket overlay' },
                { id: 'corner', label: 'Stay in corner' },
              ] as { id: BreakDisplayMode; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ breakDisplay: opt.id })}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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

          <label className="flex items-center justify-between text-sm text-ink cursor-pointer">
            <span>Auto-start breaks when focus finishes</span>
            <input
              type="checkbox"
              checked={settings.autoStartBreaks}
              onChange={(e) => onUpdateSettings({ autoStartBreaks: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
        </section>

        {/* Typing & Cat Behavior */}
        <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Keyboard &amp; cat</h2>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink-soft">Key switch sound</span>
            <div className="flex flex-wrap gap-1.5">
              {KEY_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ keySound: p.id });
                    if (p.id !== 'off') onPreviewKeySound(p.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    settings.keySound === p.id
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-canvas text-ink-soft border-warm hover:border-accent-border'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-ink">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Typing paw animations</span>
              <input
                type="checkbox"
                checked={settings.typingAnimation}
                onChange={(e) => onUpdateSettings({ typingAnimation: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Cat eyes follow cursor</span>
              <input
                type="checkbox"
                checked={settings.eyeTracking}
                onChange={(e) => onUpdateSettings({ eyeTracking: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Purr sound when patting</span>
              <input
                type="checkbox"
                checked={settings.purrOnPat}
                onChange={(e) => onUpdateSettings({ purrOnPat: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Show sticky note next to cat</span>
              <input
                type="checkbox"
                checked={settings.showStickyNote}
                onChange={(e) => onUpdateSettings({ showStickyNote: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Wallpaper Picker */}
      <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink">Desk wallpaper</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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

      {/* Developer / About */}
      <section className="bg-surface rounded-2xl border border-warm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="./icon.png"
            alt=""
            className="w-10 h-10 rounded-xl border border-warm shrink-0 object-cover"
          />
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-ink">About PurrDesk</h2>
            <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
              Developed by <span className="font-bold text-ink">Eliyas Hossain Anik</span>
            </p>
          </div>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-warm">
        <p className="text-xs text-ink-muted">
          All data stays in your browser&apos;s local storage. Reset restores the sample starter desk.
        </p>
        {!resetConfirm ? (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-warm text-xs font-semibold text-ink-soft hover:text-accent transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset local data
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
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
