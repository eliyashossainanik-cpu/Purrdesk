import type {
  AccessoryCategory,
  AccessoryItem,
  AppSettings,
  CatStyle,
  ClockThemeId,
  CoatSpec,
  DayStat,
  GlassesId,
  HatId,
  KeyboardThemeId,
  MouseThemeId,
  NeckId,
  PersistedState,
  SoundId,
  SoundMix,
  SoundSpec,
  ThemeSpec,
  TodoTask,
  WallpaperId,
} from '../types/mokataps';

export const WALLPAPER_URL = './sunset-dunes.jpg';

export const THEMES: ThemeSpec[] = [
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    description: 'Cozy parchment and terracotta.',
    canvas: '#FBF6EE',
    surface: '#FFFFFF',
    accent: '#DF5D34',
    ink: '#2A2420',
  },
  {
    id: 'matcha',
    name: 'Matcha Studio',
    description: 'Calm botanical sage and forest ink.',
    canvas: '#F2F6EE',
    surface: '#FBFCF9',
    accent: '#4A8258',
    ink: '#213026',
  },
  {
    id: 'sakura',
    name: 'Sakura Blush',
    description: 'Soft petal paper and dusty rose.',
    canvas: '#FCF4F6',
    surface: '#FFFBFD',
    accent: '#D15477',
    ink: '#342027',
  },
  {
    id: 'ocean',
    name: 'Ocean Linen',
    description: 'Crisp coastal mist and deep teal.',
    canvas: '#F1F6F8',
    surface: '#FFFFFF',
    accent: '#2A7C96',
    ink: '#1C2B36',
  },
  {
    id: 'midnight',
    name: 'Midnight Cozy',
    description: 'Warm dark room with amber glow.',
    canvas: '#16181F',
    surface: '#21242E',
    accent: '#F07C52',
    ink: '#F3EDE5',
    isDark: true,
  },
];

export const COATS: CoatSpec[] = [
  {
    id: 'black',
    name: 'Black',
    description: 'Sleek, mysterious, and great at night shifts.',
    body: '#1F1D1C',
    belly: '#2D2A28',
    innerEar: '#3E3634',
    eyeIris: '#AEE844',
    nose: '#4B4340',
    outline: '#12100F',
    pawPad: '#3B3432',
    cheek: '#FF8A80',
  },
  {
    id: 'ginger',
    name: 'Ginger',
    description: 'Warm, loud, and shares one brain cell.',
    body: '#E38A3B',
    belly: '#F7D2A3',
    innerEar: '#F2A98E',
    eyeIris: '#8FD14F',
    nose: '#D9726A',
    outline: '#8F4D1A',
    pawPad: '#E99B8E',
    cheek: '#FF9A8B',
    stripes: '#B85D1F',
  },
  {
    id: 'grey-tabby',
    name: 'Grey tabby',
    description: 'Classic stripes and a quiet hum.',
    body: '#8E9499',
    belly: '#D8DCE0',
    innerEar: '#E2B4B4',
    eyeIris: '#A7DC63',
    nose: '#C48181',
    outline: '#4D5358',
    pawPad: '#C8A3A3',
    cheek: '#F59E9E',
    stripes: '#545A60',
  },
  {
    id: 'tuxedo',
    name: 'Tuxedo',
    description: 'Dressed for your stand-up.',
    body: '#222124',
    belly: '#F9F6F1',
    innerEar: '#D89E9E',
    eyeIris: '#A8E34D',
    nose: '#DE9A9A',
    outline: '#141316',
    pawPad: '#E2A6A6',
    cheek: '#FF9696',
    tuxedoChest: true,
  },
  {
    id: 'white',
    name: 'White',
    description: 'Soft as milk, sharp as a deadline.',
    body: '#F7F4EE',
    belly: '#FFFFFF',
    innerEar: '#F2C6C6',
    eyeIris: '#7CC6F2',
    nose: '#E8A5A5',
    outline: '#C5BCB0',
    pawPad: '#F2B8B8',
    cheek: '#FFB3B3',
  },
  {
    id: 'siamese',
    name: 'Siamese',
    description: 'Cream coat, dark paws, big opinions.',
    body: '#EFE2CD',
    belly: '#FAF3E6',
    innerEar: '#6A5344',
    eyeIris: '#67B8E8',
    nose: '#594235',
    outline: '#7A6150',
    pawPad: '#664F40',
    cheek: '#EFA49B',
    points: '#5C4436',
  },
  {
    id: 'russian-blue',
    name: 'Russian Blue',
    description: 'Velvety silver-grey with emerald eyes.',
    body: '#6E7F91',
    belly: '#8EA0B2',
    innerEar: '#9FA3B5',
    eyeIris: '#5FD18D',
    nose: '#515E6E',
    outline: '#3D4956',
    pawPad: '#797E8F',
    cheek: '#E59FA3',
  },
  {
    id: 'calico',
    name: 'Calico',
    description: 'Three colours, endless energy.',
    body: '#F8F3EA',
    belly: '#FFFFFF',
    innerEar: '#EFC2B5',
    eyeIris: '#9AD65A',
    nose: '#DC9A96',
    outline: '#A59482',
    pawPad: '#ECAEAC',
    cheek: '#FFAAAA',
    patchA: '#D97B38',
    patchB: '#2E2825',
  },
  {
    id: 'tortoiseshell',
    name: 'Tortoiseshell',
    description: 'Speckled gold and cocoa, stubbornly cozy.',
    body: '#2E241E',
    belly: '#403229',
    innerEar: '#6E5042',
    eyeIris: '#9FE052',
    nose: '#634A3C',
    outline: '#1A1410',
    pawPad: '#5D463A',
    cheek: '#EC8A74',
    patchA: '#D6893A',
    patchB: '#EBB765',
  },
  {
    id: 'fluffy-longhair',
    name: 'Fluffy longhair',
    description: 'Extra floof for extra focus.',
    body: '#88929B',
    belly: '#DCE1E6',
    innerEar: '#E2B4B4',
    eyeIris: '#B0E34A',
    nose: '#B37C7C',
    outline: '#535C66',
    pawPad: '#C79F9F',
    cheek: '#F39E9E',
    stripes: '#646E78',
    fluffy: true,
  },
];

export const ACCESSORY_CATEGORIES: { id: AccessoryCategory; label: string }[] = [
  { id: 'hats', label: 'Hats' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'neck', label: 'Neck' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'mouse', label: 'Mouse' },
  { id: 'clock', label: 'Clock' },
];

export const HATS: AccessoryItem<HatId>[] = [
  { id: 'none', name: 'None' },
  { id: 'berry-beret', name: 'Berry beret', swatch: '#C94E4E' },
  { id: 'daisy-clip', name: 'Daisy clip', swatch: '#FFF9E8' },
  { id: 'honey-crown', name: 'Honey crown', swatch: '#F2C14E' },
  { id: 'tiny-top-hat', name: 'Tiny top hat', swatch: '#2C2730' },
  { id: 'beanie', name: 'Cable-knit beanie', swatch: '#7A9B8E' },
  { id: 'bucket-hat', name: 'Bucket hat', swatch: '#8FA891' },
  { id: 'chef-hat', name: 'Chef hat', swatch: '#FCF8F0' },
  { id: 'straw-sunhat', name: 'Straw sunhat', swatch: '#E9C97B' },
];

export const GLASSES: AccessoryItem<GlassesId>[] = [
  { id: 'none', name: 'None' },
  { id: 'round-tortoise', name: 'Round tortoiseshell', swatch: '#7D4E2D' },
  { id: 'heart-shades', name: 'Heart shades', swatch: '#E15A6B' },
  { id: 'half-moon', name: 'Half-moon reading', swatch: '#B38E5D' },
  { id: 'pixel-shades', name: 'Pixel sunglasses', swatch: '#1E1E22' },
  { id: 'star-frames', name: 'Star frames', swatch: '#F0B43C' },
  { id: 'monocle', name: 'Monocle', swatch: '#D7A94E' },
];

export const NECKS: AccessoryItem<NeckId>[] = [
  { id: 'none', name: 'None' },
  { id: 'red-bowtie', name: 'Red bow tie', swatch: '#D94B43' },
  { id: 'knit-scarf', name: 'Knit scarf', swatch: '#DE7A4B' },
  { id: 'bell-collar', name: 'Bell collar', swatch: '#C94B4B' },
  { id: 'bandana', name: 'Bandana', swatch: '#4B7FA3' },
  { id: 'pearls', name: 'Pearl necklace', swatch: '#F7F3EA' },
  { id: 'striped-tie', name: 'Striped tie', swatch: '#355B75' },
];

export interface KeyboardPalette {
  id: KeyboardThemeId;
  name: string;
  frame: string;
  keycap: string;
  modifier: string;
  accent: string;
  border: string;
}

export const KEYBOARD_THEMES: KeyboardPalette[] = [
  {
    id: 'retro-cream',
    name: 'Retro cream',
    frame: '#3B3633',
    keycap: '#F4EFE6',
    modifier: '#D9D1C5',
    accent: '#DF5D34',
    border: '#25211E',
  },
  {
    id: 'matcha-mint',
    name: 'Matcha mint',
    frame: '#435547',
    keycap: '#EEF3E7',
    modifier: '#B8CEB0',
    accent: '#638C63',
    border: '#2C3A2F',
  },
  {
    id: 'sakura-pink',
    name: 'Sakura pink',
    frame: '#6A4E55',
    keycap: '#FDF4F5',
    modifier: '#F2C9CF',
    accent: '#DB6E82',
    border: '#4D363C',
  },
  {
    id: 'midnight-slate',
    name: 'Midnight slate',
    frame: '#1F2633',
    keycap: '#3A4354',
    modifier: '#2B3342',
    accent: '#6AA4E8',
    border: '#131821',
  },
  {
    id: 'honey-amber',
    name: 'Honey amber',
    frame: '#5C432B',
    keycap: '#FCF4E2',
    modifier: '#EDD19B',
    accent: '#D98E2B',
    border: '#3E2B1A',
  },
  {
    id: 'lavender-cloud',
    name: 'Lavender cloud',
    frame: '#4A435A',
    keycap: '#F6F2FA',
    modifier: '#D8CCE8',
    accent: '#8B72BE',
    border: '#312B3E',
  },
];

export interface MousePalette {
  id: MouseThemeId;
  name: string;
  body: string;
  pad: string;
  accent: string;
}

export const MOUSE_THEMES: MousePalette[] = [
  { id: 'classic-red', name: 'Classic red pad', body: '#F7F3EA', pad: '#C94435', accent: '#3B3633' },
  { id: 'matcha', name: 'Matcha pad', body: '#F1F5EC', pad: '#6F9872', accent: '#425944' },
  { id: 'peach', name: 'Peach pad', body: '#FFF5F0', pad: '#E88B6A', accent: '#8A4E3B' },
  { id: 'slate', name: 'Slate pad', body: '#E1E6EC', pad: '#374151', accent: '#1F2937' },
  { id: 'butter', name: 'Butter pad', body: '#FFFDF5', pad: '#E5BE52', accent: '#7D6320' },
  { id: 'sky', name: 'Sky pad', body: '#F2F7FB', pad: '#5F95BD', accent: '#2D4D66' },
];

export interface ClockPalette {
  id: ClockThemeId;
  name: string;
  body: string;
  screen: string;
  digit: string;
  border: string;
}

export const CLOCK_THEMES: ClockPalette[] = [
  { id: 'retro-mint', name: 'Retro mint', body: '#E8E3D8', screen: '#CEE1CA', digit: '#2B3A2C', border: '#9E9789' },
  { id: 'terracotta', name: 'Terracotta', body: '#DE663F', screen: '#FFF0E8', digit: '#4A2418', border: '#9E3E20' },
  { id: 'cream', name: 'Warm cream', body: '#FAF6EE', screen: '#EFE8DA', digit: '#2A2420', border: '#C9BFAE' },
  { id: 'charcoal', name: 'Charcoal OLED', body: '#272423', screen: '#171514', digit: '#F4A261', border: '#141211' },
  { id: 'lilac', name: 'Soft lilac', body: '#DCD2EA', screen: '#F4EFFA', digit: '#3B2F4D', border: '#9F90B5' },
  { id: 'sage', name: 'Sage LCD', body: '#9BB09D', screen: '#E7EFE4', digit: '#2B3B2D', border: '#667A68' },
];

export const SOUNDS: SoundSpec[] = [
  { id: 'rain', name: 'Rain', description: 'Gentle rainfall tapping against the pane.' },
  { id: 'thunder', name: 'Thunder', description: 'Soft distant rolling rumbles.' },
  { id: 'ocean', name: 'Ocean waves', description: 'Slow rolling surf on a calm shore.' },
  { id: 'birdsong', name: 'Birdsong', description: 'Occasional morning chirps in the trees.' },
  { id: 'grassland', name: 'Grassland', description: 'Warm breeze sweeping across tall grass.' },
  { id: 'paddy', name: 'Paddy field', description: 'Quiet dusk insects and soft wind.' },
  { id: 'stream', name: 'Stream', description: 'Clear water trickling over pebbles.' },
  { id: 'fireplace', name: 'Fireplace', description: 'Warm hearth glow with subtle crackles.' },
  { id: 'white-noise', name: 'White noise', description: 'Smooth airy static to mask distractions.' },
  { id: 'brown-noise', name: 'Brown noise', description: 'Deep velvety rumble for deep focus.' },
];

export const SOUND_MIXES: SoundMix[] = [
  { id: 'rainy-night', name: 'Rainy night', sounds: { rain: 75, thunder: 35, fireplace: 45 } },
  { id: 'deep-focus', name: 'Deep focus', sounds: { 'brown-noise': 65, rain: 45 } },
  { id: 'seaside', name: 'Seaside', sounds: { ocean: 75, birdsong: 40 } },
  { id: 'countryside', name: 'Countryside', sounds: { birdsong: 55, grassland: 60, stream: 55 } },
  { id: 'by-the-fire', name: 'By the fire', sounds: { fireplace: 80, rain: 40 } },
  { id: 'evening-fields', name: 'Evening fields', sounds: { paddy: 65, grassland: 45 } },
];

export const WALLPAPERS: { id: WallpaperId; name: string; description: string; preview: string }[] = [
  {
    id: 'sunset-dunes',
    name: 'Sunset dunes',
    description: 'Warm peach horizon and rolling desert hills.',
    preview: `url(${WALLPAPER_URL})`,
  },
  {
    id: 'cream-study',
    name: 'Warm cream desk',
    description: 'Minimalist sunlight across soft linen paper.',
    preview: 'linear-gradient(145deg, #F6EEE2 0%, #EADBC6 55%, #DFC8AA 100%)',
  },
  {
    id: 'matcha-meadow',
    name: 'Matcha meadow',
    description: 'Calm botanical sage and soft daylight.',
    preview: 'linear-gradient(155deg, #DDE8D5 0%, #B8CBB0 55%, #8CA786 100%)',
  },
  {
    id: 'twilight-slate',
    name: 'Twilight study',
    description: 'Cozy evening indigo for late-night sessions.',
    preview: 'linear-gradient(160deg, #2B3046 0%, #443F5A 55%, #735762 100%)',
  },
];

export const BREAK_IDEAS: string[] = [
  'Stretch your shoulders and roll your neck gently.',
  'Pour a glass of water and step away from the screen.',
  'Look 20 feet away out a window for 20 seconds.',
  'Take five slow breaths with a long exhale.',
  'Stand up and walk around the room for a minute.',
  'Pat your cat (real or virtual) until it purrs.',
];

export const DEFAULT_BLOCKED_SITES = [
  'youtube.com',
  'tiktok.com',
  'instagram.com',
  'facebook.com',
  'reddit.com',
  'x.com',
  'netflix.com',
];

export const SITE_PRESETS = [
  'youtube.com',
  'tiktok.com',
  'instagram.com',
  'facebook.com',
  'reddit.com',
  'x.com',
  'netflix.com',
  'twitch.tv',
];

export const DEFAULT_BLOCKED_APPS = [
  'discord',
  'steam',
  'telegram',
  'whatsapp',
];

export const APP_PRESETS = [
  { id: 'discord', label: 'Discord', process: 'discord.exe' },
  { id: 'steam', label: 'Steam', process: 'steam.exe' },
  { id: 'telegram', label: 'Telegram', process: 'telegram.exe' },
  { id: 'whatsapp', label: 'WhatsApp', process: 'whatsapp.exe' },
  { id: 'spotify', label: 'Spotify', process: 'spotify.exe' },
  { id: 'roblox', label: 'Roblox', process: 'robloxplayerbeta.exe' },
];

export const SAMPLE_SITES = [
  { domain: 'youtube.com', title: 'YouTube', note: 'Video feed' },
  { domain: 'instagram.com', title: 'Instagram', note: 'Reels & stories' },
  { domain: 'facebook.com', title: 'Facebook', note: 'Social feed' },
  { domain: 'tiktok.com', title: 'TikTok', note: 'For You feed' },
  { domain: 'biology-notes.edu', title: 'Biology_Ch4.pdf', note: 'Study reading' },
  { domain: 'docs.local', title: 'Essay draft', note: 'Writing doc' },
];

export const DEFAULT_STYLE: CatStyle = {
  coat: 'black',
  hat: 'none',
  glasses: 'none',
  neck: 'none',
  keyboard: 'retro-cream',
  mouse: 'classic-red',
  clock: 'retro-mint',
};

export const DEFAULT_SETTINGS: AppSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  autoStartBreaks: false,
  breakDisplay: 'basket-overlay',
  keySound: 'creamy',
  keySoundVolume: 65,
  typingAnimation: true,
  eyeTracking: true,
  purrOnPat: true,
  showStickyNote: true,
  focusGuardEnabled: true,
  strictFocusGuard: false,
  osAppGuardEnabled: false,
  onlySoundsDuringFocus: false,
  showDesktopPet: true,
  hideOnFullscreen: true,
  clickThroughPet: false,
  launchOnStartup: false,
  autoCheckUpdates: true,
  blockedSites: DEFAULT_BLOCKED_SITES,
  blockedApps: DEFAULT_BLOCKED_APPS,
  wallpaper: 'sunset-dunes',
  theme: 'warm-cream',
};

export const DEFAULT_TASKS: TodoTask[] = [
  {
    id: 'task-1',
    title: 'Finish essay intro',
    done: false,
    createdAt: 1700000000000,
  },
  {
    id: 'task-2',
    title: 'Read chapter 4',
    done: false,
    createdAt: 1700000001000,
  },
  {
    id: 'task-3',
    title: 'Email the study group',
    done: false,
    createdAt: 1700000002000,
  },
  {
    id: 'task-4',
    title: 'Make flashcards',
    done: true,
    createdAt: 1700000003000,
    completedAt: 1700000009000,
  },
];

export const DEFAULT_WEEK_STATS: DayStat[] = [
  {
    day: 'Mon',
    label: 'Monday',
    minutes: 75,
    sessions: 3,
    completedTasks: ['Outline thesis points', 'Clear inbox', 'Organize study folder'],
  },
  {
    day: 'Tue',
    label: 'Tuesday',
    minutes: 50,
    sessions: 2,
    completedTasks: ['Review lecture slides', 'Draft reading summary'],
  },
  {
    day: 'Wed',
    label: 'Wednesday',
    minutes: 100,
    sessions: 4,
    completedTasks: ['Lab worksheet part A', 'Lab worksheet part B', 'Quiz prep notes', 'Check citations'],
  },
  {
    day: 'Thu',
    label: 'Thursday',
    minutes: 95,
    sessions: 3,
    completedTasks: ['Finish essay intro', 'Make flashcards', 'Call the dentist'],
  },
  {
    day: 'Fri',
    label: 'Friday',
    minutes: 50,
    sessions: 2,
    completedTasks: ['Polish problem set', 'Pack backpack for weekend'],
  },
  {
    day: 'Sat',
    label: 'Saturday',
    minutes: 0,
    sessions: 0,
    completedTasks: [],
  },
  {
    day: 'Sun',
    label: 'Sunday',
    minutes: 0,
    sessions: 0,
    completedTasks: [],
  },
];

export const DEFAULT_SOUND_LEVELS: Record<SoundId, number> = {
  rain: 70,
  thunder: 40,
  ocean: 65,
  birdsong: 55,
  grassland: 55,
  paddy: 60,
  stream: 60,
  fireplace: 65,
  'white-noise': 45,
  'brown-noise': 60,
};

export function createDefaultState(): PersistedState {
  return {
    style: { ...DEFAULT_STYLE },
    activeTaskId: 'task-1',
    tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
    weekStats: DEFAULT_WEEK_STATS.map((d) => ({ ...d, completedTasks: [...d.completedTasks] })),
    streakDays: 5,
    keystrokesToday: 142,
    tabsSwattedToday: 2,
    swatLog: [],
    settings: {
      ...DEFAULT_SETTINGS,
      blockedSites: [...DEFAULT_BLOCKED_SITES],
      blockedApps: [...DEFAULT_BLOCKED_APPS],
    },
    soundLevels: { ...DEFAULT_SOUND_LEVELS },
    activeSounds: [],
    masterVolume: 80,
    activeMixId: null,
    timerMode: 'focus',
    timerDurationSec: DEFAULT_SETTINGS.focusMinutes * 60,
  };
}
