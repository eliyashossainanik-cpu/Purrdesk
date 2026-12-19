export type AppTab = 'desk' | 'dress-up' | 'sounds' | 'stats' | 'settings';

export type CoatId =
  | 'black'
  | 'ginger'
  | 'grey-tabby'
  | 'tuxedo'
  | 'white'
  | 'siamese'
  | 'russian-blue'
  | 'calico'
  | 'tortoiseshell'
  | 'fluffy-longhair';

export type HatId =
  | 'none'
  | 'berry-beret'
  | 'daisy-clip'
  | 'honey-crown'
  | 'tiny-top-hat'
  | 'beanie'
  | 'bucket-hat'
  | 'chef-hat'
  | 'straw-sunhat';

export type GlassesId =
  | 'none'
  | 'round-tortoise'
  | 'heart-shades'
  | 'half-moon'
  | 'pixel-shades'
  | 'star-frames'
  | 'monocle';

export type NeckId =
  | 'none'
  | 'red-bowtie'
  | 'knit-scarf'
  | 'bell-collar'
  | 'bandana'
  | 'pearls'
  | 'striped-tie';

export type KeyboardThemeId =
  | 'retro-cream'
  | 'matcha-mint'
  | 'sakura-pink'
  | 'midnight-slate'
  | 'honey-amber'
  | 'lavender-cloud';

export type MouseThemeId =
  | 'classic-red'
  | 'matcha'
  | 'peach'
  | 'slate'
  | 'butter'
  | 'sky';

export type ClockThemeId =
  | 'retro-mint'
  | 'terracotta'
  | 'cream'
  | 'charcoal'
  | 'lilac'
  | 'sage';

export type AccessoryCategory =
  | 'hats'
  | 'glasses'
  | 'neck'
  | 'keyboard'
  | 'mouse'
  | 'clock';

export interface CatStyle {
  coat: CoatId;
  hat: HatId;
  glasses: GlassesId;
  neck: NeckId;
  keyboard: KeyboardThemeId;
  mouse: MouseThemeId;
  clock: ClockThemeId;
}

export interface CoatSpec {
  id: CoatId;
  name: string;
  description: string;
  body: string;
  belly: string;
  innerEar: string;
  eyeIris: string;
  nose: string;
  outline: string;
  pawPad: string;
  cheek: string;
  stripes?: string;
  patchA?: string;
  patchB?: string;
  points?: string;
  fluffy?: boolean;
  tuxedoChest?: boolean;
}

export interface AccessoryItem<T extends string = string> {
  id: T;
  name: string;
  swatch?: string;
  secondary?: string;
}

export interface TodoTask {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  completedAt?: number;
}

export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface DayStat {
  day: DayKey;
  label: string;
  minutes: number;
  sessions: number;
  completedTasks: string[];
}

export type TimerMode = 'focus' | 'short-break' | 'long-break' | 'stopwatch';

export type SoundId =
  | 'rain'
  | 'thunder'
  | 'ocean'
  | 'birdsong'
  | 'grassland'
  | 'paddy'
  | 'stream'
  | 'fireplace'
  | 'white-noise'
  | 'brown-noise';

export interface SoundSpec {
  id: SoundId;
  name: string;
  description: string;
}

export interface SoundMix {
  id: string;
  name: string;
  sounds: Partial<Record<SoundId, number>>;
}

export type KeySoundProfile = 'creamy' | 'thocky' | 'clicky' | 'soft' | 'off';

export type WallpaperId = 'sunset-dunes' | 'cream-study' | 'matcha-meadow' | 'twilight-slate';

export type ThemeId = 'warm-cream' | 'matcha' | 'sakura' | 'ocean' | 'midnight';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  description: string;
  canvas: string;
  surface: string;
  accent: string;
  ink: string;
  isDark?: boolean;
}

export type BreakDisplayMode = 'basket-overlay' | 'corner';

export interface SwatLogEntry {
  id: string;
  target: string;
  kind: 'site' | 'app';
  at: number;
}

export interface AppSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreaks: boolean;
  breakDisplay: BreakDisplayMode;
  keySound: KeySoundProfile;
  keySoundVolume: number;
  typingAnimation: boolean;
  eyeTracking: boolean;
  purrOnPat: boolean;
  showStickyNote: boolean;
  focusGuardEnabled: boolean;
  strictFocusGuard: boolean;
  osAppGuardEnabled: boolean;
  onlySoundsDuringFocus: boolean;
  showDesktopPet: boolean;
  hideOnFullscreen: boolean;
  clickThroughPet: boolean;
  launchOnStartup: boolean;
  autoCheckUpdates: boolean;
  blockedSites: string[];
  blockedApps: string[];
  wallpaper: WallpaperId;
  theme: ThemeId;
}

export interface PersistedState {
  style: CatStyle;
  activeTaskId: string | null;
  tasks: TodoTask[];
  weekStats: DayStat[];
  streakDays: number;
  keystrokesToday: number;
  tabsSwattedToday: number;
  swatLog: SwatLogEntry[];
  settings: AppSettings;
  soundLevels: Record<SoundId, number>;
  activeSounds: SoundId[];
  masterVolume: number;
  activeMixId: string | null;
  timerMode: TimerMode;
  timerDurationSec: number;
}
