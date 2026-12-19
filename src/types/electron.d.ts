import type { CatStyle, TimerMode } from './mokataps';

export interface SwatEventPayload {
  target: string;
  kind: 'site' | 'app';
  at: number;
}

export interface SwatStrikePayload {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bodyColor: string;
  outlineColor: string;
  padColor: string;
  target: string;
}

export interface PetSyncPayload {
  style: CatStyle;
  timerSeconds: number;
  timerRunning: boolean;
  timerMode: TimerMode;
  activeTaskTitle: string | null;
  showDesktopPet: boolean;
  hideOnFullscreen?: boolean;
  clickThroughPet?: boolean;
  launchOnStartup?: boolean;
  theme: string;
  purrOnPat: boolean;
}

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'error';

export interface UpdateStatusPayload {
  phase: UpdatePhase;
  currentVersion: string;
  latestVersion?: string;
  progress?: number;
  releaseUrl?: string;
  downloadedFile?: string;
  isPortable?: boolean;
  message?: string;
}

export interface PurrDeskDesktopAPI {
  isDesktopApp: boolean;
  platform: string;
  setGuardState: (payload: {
    active: boolean;
    strict: boolean;
    mode: string;
    secondsLeft: number;
    sites: string[];
    apps: string[];
  }) => Promise<{ ok: boolean; supported: boolean; count: number }>;
  syncState: (payload: PetSyncPayload) => Promise<{ ok: boolean }>;
  setPetVisible: (visible: boolean) => Promise<{ ok: boolean }>;
  showMainWindow: () => Promise<{ ok: boolean }>;
  sendPetAction: (action: string) => Promise<{ ok: boolean }>;
  triggerTestSwat: (target?: string) => Promise<{ ok: boolean }>;
  getAppVersion: () => Promise<string>;
  checkForUpdates: () => Promise<UpdateStatusPayload>;
  downloadUpdate: () => Promise<{ ok: boolean; error?: string }>;
  installUpdate: () => Promise<{ ok: boolean; error?: string }>;
  setAutoUpdate: (enabled: boolean) => Promise<{ ok: boolean }>;
  onAppSwatted: (callback: (payload: SwatEventPayload) => void) => () => void;
  onPetState: (callback: (payload: PetSyncPayload) => void) => () => void;
  onPetAction: (callback: (action: string) => void) => () => void;
  onUpdateStatus: (callback: (payload: UpdateStatusPayload) => void) => () => void;
  onCursorMove?: (callback: (pos: { x: number; y: number }) => void) => () => void;
  onGlobalKeyTap?: (callback: (payload: { side: 'left' | 'right' }) => void) => () => void;
  onSwatStrike?: (callback: (payload: SwatStrikePayload) => void) => () => void;
}

declare global {
  interface Window {
    purrdeskDesktop?: PurrDeskDesktopAPI;
  }
}

export {};
